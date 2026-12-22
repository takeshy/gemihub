import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { inferArea, normalizeShopUrl, resolveShop, shopBase } from "../scripts/resolve-shop.mjs";
import { createShopStore } from "./store.mjs";
import { suggestCuisine } from "../scripts/suggest-cuisine.mjs";
import { createGoogleAuth, trustedIntegration } from "./google-auth.mjs";
import { createSiteEditor } from "./site-editor-store.mjs";
import { createSiteDesignGenerator } from "./site-editor-ai.mjs";
import { createSiteImages } from "./site-images.mjs";
import { createSiteCapture } from "./site-capture.mjs";
import { createChatDocuments, createDocumentImporter } from "./chat-documents.mjs";
import { createNum05Login, NUM05_LOGIN_PAGE, NUM05_REGISTRY_ID } from "./num05-login.mjs";

async function body(req, limit = 1024 * 1024) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || "")) {
    const error = new Error("JSONで送信してください"); error.status = 415; throw error;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) { const error = new Error("送信内容が大きすぎます"); error.status = 413; throw error; }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new Error("JSONを読み込めませんでした"); }
}

export function createAdminServer({ root = process.env.PARENT_ROOT || fileURLToPath(new URL("../", import.meta.url)), production = false, store = createShopStore({ root, production }), resolver = resolveShop, geminiApiKey = process.env.GEMINI_API_KEY || "", cuisineSuggester = suggestCuisine, auth = createGoogleAuth({ root }), integrationSecret = process.env.PARENT_INTEGRATION_SECRET || "", shopOrigin = process.env.SHOP_ADMIN_ORIGIN || "http://127.0.0.1:3000", publicOrigin = process.env.PARENT_ORIGIN?.startsWith("https://") ? process.env.PARENT_ORIGIN : "", fetch: fetchImpl = globalThis.fetch, capture = createSiteCapture() } = {}) {
  const external = publicOrigin ? new URL(publicOrigin) : null;
  if (external && (external.protocol !== "https:" || external.origin !== publicOrigin)) throw new Error("公開管理画面のURLはHTTPSのオリジンを指定してください");
  const siteEditor = createSiteEditor({ root, configured: !!geminiApiKey, generate: createSiteDesignGenerator({ apiKey: geminiApiKey, fetch: fetchImpl }) });
  const siteImages = createSiteImages({ root });
  const chatDocuments = createChatDocuments({ root });
  const num05Login = createNum05Login({ fetch: fetchImpl });
  const importDocument = createDocumentImporter({ apiKey: geminiApiKey, fetch: fetchImpl });
  const publicPage = new URL(process.env.AGENT_PARENT_URL || "http://localhost:8090");
  if (publicPage.username || publicPage.password || (publicPage.protocol !== "https:" && !(publicPage.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(publicPage.hostname)))) throw new Error("お店さがしの公開URLを確認してください");
  const industries = { restaurant: "飲食店", other: "お店", nail: "ネイルサロン", hair: "美容室" };
  async function syncPublishedShop(input, remove) {
    if (!input || typeof input.shopId !== "string" || !/^[a-f0-9-]{36}$/.test(input.shopId)
      || typeof input.slug !== "string" || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(input.slug)) {
      throw new Error("店舗の識別情報が不正です");
    }
    // The integration can only list local storefronts. The origin is deployment configuration,
    // never a URL supplied by the caller.
    const page = new URL(`/s/${input.slug}`, normalizeShopUrl(shopOrigin, { production })).href;
    const current = await store.get();
    const existing = current.shops.find(shop => shopBase(shop.pageUrl) === page);
    if (remove) {
      if (existing && current.cache[existing.id]?.publishedShopId === input.shopId) {
        await store.delete(existing.id, current.revision);
      }
      return { ok: true };
    }
    if (!Object.hasOwn(industries, input.industry) || typeof input.name !== "string" || !input.name.trim() || input.name.length > 100
      || typeof input.address !== "string" || input.address.length > 500 || typeof input.description !== "string" || input.description.length > 2000
      || typeof input.reservations !== "boolean" || !["", "reservation_concierge", "shop_guide"].includes(input.network)) {
      throw new Error("公開店舗の情報が不正です");
    }
    // The operator might already have entered this storefront and edited its wording or links.
    if (existing && current.cache[existing.id]?.publishedShopId !== input.shopId) return { ok: true, added: false };
    if (!existing && (input.updateOnly || current.shops.some(shop => current.cache[shop.id]?.publishedShopId === input.shopId))) return { ok: true, added: false };
    const id = current.shops.some(shop => shop.id === input.slug) ? `shop-${input.shopId}` : input.slug;
    const entry = {
      id, name: input.name, area: inferArea(input.address) || "未設定", cuisine: industries[input.industry],
      pageUrl: page, address: input.address, description: input.description, reservationEnabled: input.reservations,
      ...(input.network ? { networkUrl: `${page}/agent/${input.network}` } : {}),
      ...(input.reservations ? { reservationUrl: input.industry === "restaurant" ? `${page}/reserve` : `${page}?pane=reserve` } : {}),
    };
    if (existing) {
      const updated = { ...existing, reservationEnabled: entry.reservationEnabled };
      const previousIndustry = current.cache[existing.id]?.publishedIndustry;
      const wasGenerated = previousIndustry ? existing.cuisine === industries[previousIndustry] : Object.values(industries).includes(existing.cuisine);
      if (wasGenerated) updated.cuisine = industries[input.industry];
      for (const field of ["networkUrl", "reservationUrl"]) {
        if (entry[field]) updated[field] = entry[field];
        else delete updated[field];
      }
      if (existing.networkUrl !== updated.networkUrl) delete updated.mcpUrl;
      if (previousIndustry !== input.industry || JSON.stringify(updated) !== JSON.stringify(existing)) {
        await store.save(current.shops.map(shop => shop.id === existing.id ? updated : shop), { [existing.id]: { publishedIndustry: input.industry } }, current.revision);
      }
      return { ok: true, added: false };
    }
    await store.save([...current.shops, entry], { [id]: { publishedShopId: input.shopId, publishedIndustry: input.industry, status: "connected" } }, current.revision);
    return { ok: true, added: true };
  }
  return createServer(async (req, res) => {
    const pathname = req.url.split("?", 1)[0];
    const proxyLogin = pathname.match(/^\/api\/shops\/([^/]+)\/proxy-login$/);
    const loginForm = proxyLogin && req.method === "POST" && req.headers["content-type"]?.split(";")[0] === "application/x-www-form-urlencoded";
    const send = (status, data) => {
      req.resume();
      if (loginForm && data.error) {
        res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end(`Num05の代理ログイン\n\n${data.error}\n\n運営管理のタブに戻ってください。`);
      }
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(data));
    };
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const registryPage = req.method === "GET" && ["/", "/index.html"].includes(pathname);
    // A native same-origin form POST needs its Origin for the CSRF check below.
    res.setHeader("Referrer-Policy", registryPage ? "same-origin" : "no-referrer");
    res.setHeader("Content-Security-Policy", `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'self'${registryPage ? ` ${NUM05_LOGIN_PAGE}` : ""}; frame-ancestors 'none'`);
    try {
      // Private server-to-server mail uses its shared secret independently of browser hosts/origins.
      if (req.method === "POST" && req.url === "/api/internal/mail") {
        if (!trustedIntegration(req, integrationSecret) || !auth) return send(403, { error: "メールの依頼元を確認できません" });
        const message = await body(req, 15 * 1024 * 1024);
        await auth.mail(message, message.senderEmail);
        return send(200, { ok: true });
      }
      if (["POST", "DELETE"].includes(req.method) && req.url === "/api/internal/shops") {
        if (!trustedIntegration(req, integrationSecret)) return send(403, { error: "店舗アプリからの依頼か確認できません" });
        return send(200, await syncPublishedShop(await body(req, 20000), req.method === "DELETE"));
      }
      const port = req.socket.localPort;
      const hosts = [`127.0.0.1:${port}`, `localhost:${port}`, ...(port === 80 ? ["127.0.0.1", "localhost"] : [])];
      if (external ? req.headers.host !== external.host : !hosts.includes(req.headers.host)) return send(403, { error: "管理画面のURLからアクセスしてください" });
      const origin = external?.origin || `http://${req.headers.host}`;
      const url = new URL(req.url, origin);
      if (url.origin !== origin) return send(403, { error: "接続先が不正です" });
      if (!["GET", "HEAD"].includes(req.method) && req.headers.origin !== origin) return send(403, { error: "管理画面と同じOriginから操作してください" });
      const oauthReturn = req.method === "GET" && ["/auth/google/callback", "/auth/demo"].includes(url.pathname);
      const pageNavigation = req.method === "GET" && url.pathname === "/" && req.headers["sec-fetch-mode"] === "navigate" && req.headers["sec-fetch-dest"] === "document";
      if (req.headers["sec-fetch-site"] === "cross-site" && !oauthReturn && !pageNavigation) return send(403, { error: "別サイトからはアクセスできません" });
      if (auth && req.method === "GET" && url.pathname === "/auth/google") return await auth.begin(res, origin);
      if (auth && req.method === "GET" && url.pathname === "/auth/google/callback") return await auth.callback(req, res, url, origin);
      if (auth?.demo && req.method === "GET" && url.pathname === "/auth/demo") return await auth.demo(res, url, origin);
      const user = auth ? await auth.session(req) : { email: "test-operator@example.com" };
      if (req.method === "GET" && url.pathname === "/api/session") return send(200, { ...(auth ? auth.status(user) : { user, configured: true }), ...(user && num05Login.configured() ? { proxyLoginShopId: NUM05_REGISTRY_ID } : {}) });
      if (req.method === "POST" && url.pathname === "/api/logout") { if (auth) await auth.logout(req, res, origin); return send(200, { ok: true }); }
      if (url.pathname.startsWith("/api/") && !user) return send(401, { error: "運営者としてGoogleにログインしてください" });
      if (req.method === "POST" && proxyLogin) {
        const shop = (await store.get()).shops.find(shop => shop.id === proxyLogin[1]);
        const result = await num05Login.issue(shop, user);
        if (loginForm) {
          req.resume();
          res.writeHead(303, { Location: result.loginUrl });
          return res.end();
        }
        return send(200, result);
      }
      if (req.method === "GET" && url.pathname === "/api/chat-documents") return send(200, await chatDocuments.get());
      if (req.method === "POST" && url.pathname === "/api/chat-documents/import") return send(200, await importDocument(await body(req, 8 * 1024 * 1024)));
      if (req.method === "PUT" && url.pathname === "/api/chat-documents") return send(200, await chatDocuments.save(await body(req, 8 * 1024 * 1024)));
      const documentMatch = url.pathname.match(/^\/api\/chat-documents\/([a-f0-9-]{36})$/);
      if (req.method === "DELETE" && documentMatch) return send(200, await chatDocuments.delete(documentMatch[1], req.headers["if-match"]));
      if (req.method === "GET" && url.pathname === "/api/site/images") return send(200, await siteImages.list());
      const imageMatch = url.pathname.match(/^\/api\/site\/images\/([a-f0-9]{64})$/);
      if (req.method === "GET" && imageMatch) return send(200, await siteImages.read(imageMatch[1]));
      if (req.method === "POST" && url.pathname === "/api/site/images") return send(200, await siteImages.upload(await body(req, 14 * 1024 * 1024)));
      if (req.method === "POST" && url.pathname === "/api/site/capture") {
        const input = await body(req);
        if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some(k => !["sourceId", "revision", "width"].includes(k)) || typeof input.revision !== "string" || ![390,1280].includes(input.width)) return send(400, { error: "画面の取り込み設定を確認してください。" });
        const html = await siteEditor.preview(input.sourceId || "published", (await store.get()).shops, input.revision);
        return send(200, await capture({ html, width: input.width }));
      }
      if (req.method === "GET" && url.pathname === "/api/site") return send(200, { ...await siteEditor.get(), publicUrl: publicPage.href });
      if (req.method === "GET" && url.pathname === "/api/site/preview") {
        const html = await siteEditor.preview(url.searchParams.get("source") || "published", (await store.get()).shops);
        res.setHeader("Content-Security-Policy", "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src https: data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'");
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); return res.end(html);
      }
      if (req.method === "POST" && ["/api/site/proposals", "/api/site/publish"].includes(url.pathname)) {
        const input = await body(req, 8 * 1024 * 1024);
        const allowed = url.pathname.endsWith("proposals") ? ["request", "revision", "sourceId", "media", "imageIds"] : ["revision", "sourceId"];
        if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some(k => !allowed.includes(k))) return send(400, { error: "変更内容の形式を確認してください" });
        if (url.pathname.endsWith("publish")) return send(200, { ...await siteEditor.publish(input, user), publicUrl: publicPage.href });
        const controller = new AbortController(); res.once("close", () => { if (!res.writableFinished) controller.abort(); });
        return send(200, { ...await siteEditor.propose(input, user, (await store.get()).shops, controller.signal), publicUrl: publicPage.href });
      }
      if (req.method === "POST" && url.pathname === "/api/invitations") {
        if (integrationSecret.length < 32) return send(503, { error: "店舗への招待設定が必要です" });
        const target = new URL(shopOrigin);
        if (target.protocol !== "https:" && !(target.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(target.hostname))) return send(503, { error: "店舗アプリのURL設定を確認してください" });
        const input = await body(req);
        const response = await fetchImpl(new URL("/api/platform/invitations", target), { method: "POST", redirect: "error", signal: AbortSignal.timeout(20000), headers: { "Content-Type": "application/json", Origin: target.origin, Authorization: `Bearer ${integrationSecret}` }, body: JSON.stringify({ email: input.email, name: input.name, industry: input.industry, senderEmail: user.email }) });
        if (!response.ok) { const error = await response.json().catch(() => ({})); return send(response.status, { error: error.error || "招待メールを送信できませんでした" }); }
        await response.body?.cancel();
        return send(200, { ok: true, message: "招待メールを送りました。" });
      }
      if (req.method === "GET" && url.pathname === "/api/shops") return send(200, await store.get());
      if (req.method === "POST" && url.pathname === "/api/resolve") {
        const input = await body(req);
        const current = await store.get();
        if (input.id !== undefined && !current.shops.some(shop => shop.id === input.id)) throw new Error("編集する店が見つかりません");
        try {
          return send(200, await resolver(input.url, { shops: current.shops, editingId: input.id, networkIndex: input.networkIndex, discovery: true, production,
            suggestCuisine: details => cuisineSuggester(details, { apiKey: geminiApiKey }) }));
        } catch (error) {
          if (input.id) await store.recordError(input.id, error.message);
          throw error;
        }
      }
      if (req.method === "PUT" && url.pathname === "/api/shops") {
        const input = await body(req);
        return send(200, await store.save(Array.isArray(input) ? input : input.shops, input.cache || {}, input.revision));
      }
      const match = url.pathname.match(/^\/api\/shops\/([^/]+)$/);
      if (req.method === "DELETE" && match) return send(200, await store.delete(decodeURIComponent(match[1]), req.headers["if-match"]));
      const assets = { "/chat-documents-ui.js": ["chat-documents-ui.js", "text/javascript"], "/page-editor": ["dist/index.html", "text/html"], "/editor.js": ["dist/editor.js", "text/javascript"], "/editor.css": ["dist/editor.css", "text/css"], "/": ["index.html", "text/html"], "/index.html": ["index.html", "text/html"], "/admin.js": ["admin.js", "text/javascript"], "/site-editor.js": ["site-editor.js", "text/javascript"], "/admin.css": ["admin.css", "text/css"], "/shop-data.js": ["../site/shop-data.js", "text/javascript"] };
      if (["GET", "HEAD"].includes(req.method) && Object.hasOwn(assets, url.pathname)) {
        const [file, type] = assets[url.pathname];
        const data = await readFile(new URL(file, import.meta.url));
        res.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
        return res.end(req.method === "HEAD" ? undefined : data);
      }
      return send(404, { error: "見つかりません" });
    } catch (error) { if (!res.headersSent && !res.destroyed) send(error.status || 400, { error: error.message }); }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== "--production")) throw new Error("Usage: npm run admin -- [--production]");
  const port = Number(process.env.ADMIN_PORT || 8091);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("ADMIN_PORTは1〜65535で指定してください");
  const server = createAdminServer({ production: args.includes("--production") });
  server.on("error", error => { console.error(error.message); process.exitCode = 1; });
  server.listen(port, process.env.ADMIN_HOST || "127.0.0.1", () => console.log(`店舗管理: ${process.env.PARENT_ORIGIN || `http://127.0.0.1:${port}`}/${args.includes("--production") ? " (production)" : ""}`));
}
