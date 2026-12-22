import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createAdminServer } from "../admin/server.mjs";
import { generatedFiles } from "../admin/store.mjs";
import { initializeTown, linkTownInputs } from "./hybrid-town-admin.mjs";
import { createGuide } from "./public-guide.mjs";
import { digest } from "./town-pack.mjs";
import { townFactsFromStorefront } from "./town-mcp.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const site = join(root, "site");
const basePath = "/admin/town";
const mutable = /^(?:site\/(?:shops\.json|chat-documents\.json|chat-document-files\/[a-f0-9-]+\.pdf|page-images\/[a-f0-9]{64}\.webp)|admin\/(?:(?:cache|site-editor|chat-documents)\.json|site-images\/[a-f0-9]{64}\.(?:webp|json)|offline-towns\/[a-z0-9-]+(?:\.json|\/[a-f0-9]{64}\.pmtiles)))$/;
const directories = new Set(["site", "admin", "site/chat-document-files", "site/page-images", "admin/site-images", "admin/offline-towns"]);
async function* savedFiles(data, folder = "") {
  for (const entry of await readdir(join(data, folder), { withFileTypes: true })) {
    const path = folder ? folder + "/" + entry.name : entry.name;
    if (entry.isDirectory() && (directories.has(path) || /^admin\/offline-towns\/[a-z0-9-]+$/.test(path)))
      yield* savedFiles(data, path);
    else if (entry.isFile() && mutable.test(path)) yield path;
  }
}

const objectName = hash => "town/objects/" + hash;
const scratch = () => mkdtemp(join(tmpdir(), "gemihub-town-"));
const remove = data => rm(data, { recursive: true, force: true }).catch(error => console.error("Town cleanup", error.code));
const types = {
  ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".html": "text/html; charset=utf-8", ".webp": "image/webp", ".pdf": "application/pdf", ".txt": "text/plain",
};
const compiled = new Set(generatedFiles.map(path => path.slice("site/".length)));
const assets = /^(?:[a-z0-9-]+\.(?:css|js)|runtime\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9._-]+\.(?:js|mjs|txt)|media\/[a-z0-9-]+\.webp|saved\/okurayama\/sw\.js|hybrid-config\.json)$/;
async function serveFile(req, res, name, data) {
  const generated = compiled.has(name) && !["_headers", "reservation_finder.hocon"].includes(name);
  const published = generated || mutable.test("site/" + name) || /^design-[a-f0-9]{20}\.css$/.test(name);
  if (published || assets.test(name)) {
    try {
      const bytes = await readFile(join(published ? join(data, "site") : site, name));
      if (generated && !name.startsWith("bridge/")) res.setHeader("Access-Control-Allow-Origin", "*");
      if (name === "runtime/sandbox-worker.js")
        res.setHeader("Content-Security-Policy", "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'");
      if (name === "bridge/action-bridge.html") res.removeHeader("X-Frame-Options");
      res.writeHead(200, { "Content-Type": types[extname(name)], "Cache-Control": "no-cache" });
      res.end(req.method === "HEAD" ? undefined : bytes);
      return;
    } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
  res.writeHead(404);
  res.end();
}

export async function mountTown({ origin, shopOrigin, current, publish, files, samples }) {
  let release = await current();
  const initial = await scratch();
  try {
    await mkdir(join(initial, "site"));
    // Seed only a new guide. An operator's saved list (including an empty one)
    // always wins, so deleted samples do not come back on the next deployment.
    if (!release) {
      const shops = samples ? [
        { id: "nail-takeshy-work", name: "Num05", area: "神奈川県横浜市港北区大倉山", cuisine: "ネイルサロン",
          address: "神奈川県横浜市港北区大倉山２丁目１０（大倉山公園）", industry: "nail",
          pageUrl: "https://nail.takeshy.work/", description: "大倉山公園のネイルサロンのデモサイトです。", reservationEnabled: false },
        ...samples.map(({ facts, ...shop }) => shop),
      ] : [];
      await writeFile(join(initial, "site/shops.json"), JSON.stringify({ version: 1, shops }, null, 2) + "\n");
    }
    if (samples) {
      const facts = Object.fromEntries(samples.map(shop => [shop.id, townFactsFromStorefront(shop.facts, shop.pageUrl)]));
      await writeFile(join(initial, "site/shop-public-facts.json"), JSON.stringify(facts));
    }
    for (const { path, hash } of release?.entries || []) {
      if (!mutable.test(path) || !/^[a-f0-9]{64}$/.test(hash)) throw new Error("Invalid town release");
      const bytes = await files.read(objectName(hash));
      if (!bytes || digest(bytes) !== hash) throw new Error("Incomplete town release");
      await mkdir(dirname(join(initial, path)), { recursive: true });
      await writeFile(join(initial, path), bytes);
    }
    await initializeTown({ root, data: initial, origin });
  } catch (error) { await remove(initial); throw error; }

  const operators = new WeakMap();
  function instance(data) {
    const guide = createGuide(data, shopOrigin, site);
    const admin = createAdminServer({
      root: data, basePath, production: true, publicOrigin: shopOrigin, finderUrl: origin, shopOrigin,
      publishedTownShops: guide.publishedShops,
      auth: {
        session: req => operators.get(req),
        status: user => ({ user, configured: true, canManageTowns: !!user, invitations: false }),
      },
    });
    return { data, guide, admin, readers: 0 };
  }
  let live = instance(initial);
  async function read(fn) {
    const version = live;
    version.readers++;
    try { return await fn(version); }
    finally { if (!--version.readers && version !== live) await remove(version.data); }
  }

  async function commit(stage) {
    const entries = [];
    const known = new Set(release?.entries.map(item => item.hash));
    for await (const path of savedFiles(stage.data)) {
      const bytes = await readFile(join(stage.data, path));
      const hash = digest(bytes);
      if (!known.has(hash)) await files.write(objectName(hash), bytes, "application/octet-stream");
      entries.push({ path, hash });
    }
    release = await publish(release?.revision, entries);
    const previous = live;
    live = stage;
    if (!previous.readers) await remove(previous.data);
  }

  // Keep the old directory online until the complete replacement has been saved.
  let pending = Promise.resolve();
  async function edit(req, res) {
    const data = await scratch();
    try {
      const inputs = new Set(["src", "vendor", "site/runtime"].map(name => join(live.data, name)));
      await cp(live.data, data, { recursive: true, filter: path => !inputs.has(path) });
      await linkTownInputs(root, data);
      const stage = instance(data);
      await stage.admin.handleRequest(req, res, () => commit(stage));
    } finally { if (data !== live.data) await remove(data); }
  }
  return {
    async close() { await pending; await remove(live.data); },
    async admin(req, res, email) {
      operators.set(req, { email, canManageTowns: true });
      const path = new URL(req.url, shopOrigin).pathname.slice(basePath.length);
      if (path === "/api/logout" || path.startsWith("/auth/") || path.startsWith("/api/internal/")) {
        res.writeHead(404); res.end(); return;
      }
      const write = ["PUT", "DELETE"].includes(req.method) ||
        req.method === "POST" && ["/api/site/images", "/api/site/publish", "/api/site/proposals"].includes(path);
      if (!write) return read(version => version.admin.handleRequest(req, res));
      const next = pending.then(() => edit(req, res));
      pending = next.catch(() => {});
      return next;
    },
    async serve(req, res, url) {
      if (url.pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
      res.removeHeader("Content-Security-Policy");
      res.setHeader("Referrer-Policy", "no-referrer");
      res.setHeader("Content-Language", "ja");
      return read(async ({ data, guide }) => {
        if (["/", "/index.html"].includes(url.pathname)) {
          const headers = await readFile(join(data, "site/_headers"), "utf8");
          const policy = headers.match(/^\/\n  Content-Security-Policy: (.+)$/m)?.[1];
          if (!policy) throw new Error("Missing town security policy");
          res.setHeader("Content-Security-Policy", policy + "; frame-ancestors 'none'");
        }
        if (await guide.handle(req, res, url)) return;
        if (!["GET", "HEAD"].includes(req.method)) { res.writeHead(405); res.end(); return; }
        return serveFile(req, res, url.pathname.slice(1), data);
      });
    },
  };
}
