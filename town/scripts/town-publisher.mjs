import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { defaultTown, emptyTownPage, retiredTownId, townPaths, validTownId } from "../site/town-area.js";
import { livePack, packContents, publicSnapshot } from "./town-pack.mjs";
import { publicTownHomepage, savedHomepage } from "./town-home.mjs";

const mime = { ".js": "text/javascript", ".css": "text/css", ".txt": "text/plain", ".pmtiles": "application/octet-stream" };
const readTemplate = site => readFile(join(site, "town-pack/manifest.json"), "utf8").then(JSON.parse);

export async function checkTownSize(area, shops, site, published) {
  const [template, home] = await Promise.all([readTemplate(site), savedHomepage(site, published, area)]);
  packContents(template, shops, area, home);
}

/** Serve the same public catalog on the hybrid host and the standalone town guide. */
export function townPublisher({ site, published = site, catalog, publishedShops }) {
  const handlers = new Map();
  let template;
  return async (req, res, url) => {
    const saved = /^\/saved\/([^/]+)\/(?:index\.html)?$/.exec(url.pathname);
    const home = ["/", "/index.html"].includes(url.pathname);
    if (!home && !saved && !url.pathname.startsWith("/town-pack/")) return false;
    function send(status, type, bytes) {
      res.writeHead(status, { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "no-cache" });
      res.end(req.method === "HEAD" ? undefined : bytes);
      return true;
    }
    if (!["GET", "HEAD"].includes(req.method)) return send(405, "text/plain");
    if ((home && url.searchParams.get("town") === retiredTownId) || saved?.[1] === retiredTownId) {
      const params = new URLSearchParams(url.searchParams);
      params.set("town", defaultTown.id);
      res.writeHead(302, { Location: "/?" + params, "Cache-Control": "no-store" });
      res.end();
      return true;
    }
    if (home) {
      const html = await readFile(join(published, "index.html"), "utf8");
      const scoped = url.searchParams.has("town");
      let page;
      try {
        const towns = await catalog.list();
        const id = url.searchParams.get("town") ?? defaultTown.id;
        const area = towns.find(item => item.id === id);
        if (!area) {
          if (scoped) return send(404, "text/plain", "Town not found");
          return send(200, "text/html; charset=utf-8", html);
        }
        // "/" stays the full directory, so shops outside every town and older /?shop= links still resolve.
        // Only an explicit ?town= page narrows the list to that town's shops.
        let shopIds = scoped ? area.shopIds : null;
        // Use the same shop rows as the town's download, so the page and the saved pack list the same shops.
        if (scoped && !shopIds) shopIds = JSON.parse(publicSnapshot(await publishedShops(), area)).map(shop => shop.id);
        page = publicTownHomepage(html, { ...area, shopIds }, towns);
      } catch (error) {
        // A broken town record or an edited layout must not take the main guide down.
        if (scoped) throw error;
        console.error("Town homepage fell back to the published page:", error.message);
        page = html;
      }
      return send(200, "text/html; charset=utf-8", page);
    }
    if (saved) {
      const area = await catalog.get(saved[1]);
      if (!area) return send(404, "text/plain", "Town not found");
      const html = await readFile(join(site, "saved", defaultTown.id, "index.html"), "utf8");
      return send(200, "text/html; charset=utf-8", emptyTownPage(html, area.id));
    }
    const match = /^\/town-pack\/(?:(?<id>[a-z0-9-]+)\/)?(?<file>[a-z.]+)$/.exec(url.pathname);
    if (!match) return send(404, "text/plain");
    const { file, id = defaultTown.id } = match.groups;
    if (!validTownId(id)) return send(404, "text/plain");
    const area = await catalog.get(id);
    if (!area) return send(404, "text/plain");
    template ??= await readTemplate(site);
    const mapFile = townPaths(id).mapFile;
    const bundledMap = template.files.find(entry => entry.name.endsWith(".pmtiles"));
    if (file !== mapFile && !template.files.some(entry => entry.name === file && entry.name !== bundledMap.name) && file !== "manifest.json")
      return send(404, "text/plain");
    if (!handlers.has(id)) handlers.set(id, livePack(template, publishedShops,
      area => savedHomepage(site, published, area), () => catalog.get(id)));
    const normalized = new URL(url);
    normalized.pathname = "/town-pack/" + file;
    if (await handlers.get(id)(req, res, normalized)) return true;

    let target = join(site, "town-pack", file);
    if (file === mapFile) {
      const hash = url.searchParams.get("v") ?? area.map?.sha256 ?? bundledMap.sha256;
      if (!/^[a-f0-9]{64}$/.test(hash)) return send(404, "text/plain");
      target = hash === bundledMap.sha256 ? join(site, "town-pack", bundledMap.name) : catalog.mapPath(id, hash);
    }
    try { return send(200, mime[extname(file)], await readFile(target)); }
    catch (error) { if (error.code !== "ENOENT") throw error; return send(404, "text/plain"); }
  };
}
