import assert from "node:assert/strict";
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { google } from "googleapis";
import { createApp } from "../server/app.ts";
import { digest } from "../server/auth.ts";
import { Store } from "../server/store.ts";
import { createTown } from "../server/town.ts";

test("the production guide shares only the operator's published directory, across restarts", async t => {
  const app = "app.example.org", guide = "town.shops.example.org", origin = "https://" + app;
  const operator = "town-admin@example.org";
  const settings = { APP_ORIGIN: origin, SITE_DOMAIN: "shops.example.org", ADMIN_EMAILS: operator, GOOGLE_CLIENT_ID: "test-client", ACCESS_PASSWORD: "invite-only" };
  for (const [key, value] of Object.entries(settings)) {
    const old = process.env[key];
    process.env[key] = value;
    t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old; });
  }
  const store = new Store(":memory:");
  t.after(() => store.close());
  for (const [key, email] of [["admin", operator], ["owner", "owner@example.org"]]) {
    await store.put("session", digest(key!), { user: { email, role: "owner" }, expires: Date.now() + 60000 });
  }
  async function start(samples = false) {
    const town = createTown(store, origin, settings.SITE_DOMAIN, samples);
    t.after(() => town.close());
    const server = createApp({ store, fictionalDemo: false, town });
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    t.after(() => new Promise<void>(resolve => { server.closeAllConnections(); server.close(() => resolve()); }));
    const port = (server.address() as AddressInfo).port;
    return (host: string, path: string, session = "", data?: unknown, source = origin, method = data ? "PUT" : "GET") =>
      new Promise<{ status: number; body: string; location?: string; cookies: string[] }>((resolve, reject) => {
        const req = request({ host: "127.0.0.1", port, path, method,
          headers: { Host: host, Origin: source, Cookie: "gemihub_session=" + session, "Content-Type": "application/json" },
        }, res => {
          let body = "";
          res.setEncoding("utf8");
          res.on("data", chunk => { body += chunk; });
          res.on("end", () => resolve({ status: res.statusCode!, body, location: res.headers.location, cookies: res.headers["set-cookie"] || [] }));
        });
        req.on("error", reject);
        req.end(data ? JSON.stringify(data) : undefined);
      });
  }
  const blank = await start();
  assert.deepEqual(JSON.parse((await blank(guide, "/shops.json")).body).shops, []);
  const get = await start(true);
  const registry = "/admin/town/api/shops";
  assert.equal((await get(app, "/admin/")).location, "/admin");
  assert.equal((await get(app, "/admin/town/")).location, "/admin?next=town");
  assert.equal((await get(app, "/admin/town", "owner")).location, "/admin?next=town");
  assert.equal((await get(app, "/admin?next=town", "admin")).location, "/admin/town/");
  assert.equal((await get(app, "/judge-menu", "admin")).status, 404);
  assert.equal((await get(app, "/auth/google?admin=https://other.example.org/")).status, 400);
  assert.equal((await get(app, "/auth/google?admin=town&host=other.example.org")).status, 400);
  const prototype = google.auth.OAuth2.prototype as unknown as Record<"getToken" | "verifyIdToken", (...args: unknown[]) => Promise<unknown>>;
  let email = "not-an-admin@example.org";
  t.mock.method(prototype, "getToken", async () => ({ tokens: { id_token: "id" } }));
  t.mock.method(prototype, "verifyIdToken", async () => ({ getPayload: () => ({ email_verified: true, email }) }));
  async function signIn(target: "town" | "site", cancel = false) {
    const start = await get(app, "/auth/google?admin=" + target, "owner");
    const auth = new URL(start.location!);
    assert.equal(auth.searchParams.get("prompt"), "select_account");
    assert.equal(auth.searchParams.get("scope"), "openid email profile");
    assert.equal(auth.searchParams.get("access_type"), "online");
    const cookie = start.cookies[0].split(";")[0];
    const callback = "/auth/google/callback?state=" + auth.searchParams.get("state") + (cancel ? "&error=access_denied" : "&code=test");
    assert.equal((await get(app, callback, "owner")).status, 400);
    return get(app, callback, "owner; " + cookie);
  }
  assert.equal((await signIn("site", true)).location, "/admin?error=cancelled");
  const denied = await signIn("town");
  assert.equal(denied.location, "/admin?next=town&error=forbidden");
  assert.ok(!denied.cookies.some(cookie => cookie.startsWith("gemihub_session=")));
  email = operator.toUpperCase();
  for (const target of ["site", "town"] as const) {
    const done = await signIn(target);
    assert.equal(done.location, target === "site" ? "/admin" : "/admin/town/");
    const token = done.cookies.find(cookie => cookie.startsWith("gemihub_session="))!.split(";")[0].split("=")[1];
    assert.ok(token);
    assert.equal(JSON.parse((await get(app, "/api/session", token)).body).user.admin, true);
    assert.equal((await get(app, registry, token)).status, 200);
    const status = JSON.parse((await get(app, "/api/admin/status", token)).body);
    assert.equal(status.town, "https://" + guide);
    assert.ok(!("judge" in status) && !("demoGoogle" in status));
    assert.equal((await get(app, "/api/workspace", token)).status, 401);
    assert.equal((await get(app, "/api/logout", token, {}, origin, "POST")).status, 200);
    assert.equal((await get(app, registry, token)).status, 404);
  }
  assert.deepEqual(await store.list("user"), []);
  assert.equal((await get(app, "/town/?town=nakazaki")).location, "https://" + guide + "/?town=nakazaki");
  assert.equal((await get(guide, "/?town=nakazaki")).location, "/?town=okurayama");
  assert.equal((await get(guide, "/saved/nakazaki/")).location, "/?town=okurayama");
  assert.equal((await get(guide, "/town-pack/nakazaki.pmtiles")).status, 404);
  assert.equal((await get(guide, "/town-pack/nakazaki/manifest.json")).status, 404);
  assert.equal((await get(app, registry)).status, 404);
  assert.equal((await get(app, registry, "owner")).status, 404);
  assert.equal((await get(guide, registry, "admin")).status, 404);
  assert.equal((await get(guide, "/admin/cache.json")).status, 404);
  const page = await get(guide, "/");
  assert.equal(page.status, 200, page.body.slice(0, 200));
  assert.match(page.body, /id="guide-device"/);
  assert.match(page.body, /id="town-download"/);
  assert.match(page.body, /大倉山をダウンロード/);
  assert.doesNotMatch(page.body, /中崎町|nakazaki/i);
  assert.equal((await get(guide, "/runtime/index.js")).status, 200);
  const catalog = JSON.parse((await get(guide, "/shops.json")).body).shops;
  assert.deepEqual(catalog.map((shop: { name: string }) => shop.name),
    ["Num05", "炉端 灯", "トラットリア ソーレ", "広東 龍", "文具と器 こまど"]);
  const areas = JSON.parse((await get(app, "/admin/town/api/offline-towns", "admin")).body).areas;
  assert.equal(areas.length, 1);
  assert.equal(areas[0].id, "okurayama");
  assert.deepEqual(areas[0].shopIds, catalog.map((shop: { id: string }) => shop.id));
  const pack = JSON.parse((await get(guide, "/town-pack/manifest.json")).body);
  assert.equal(pack.areaId, "okurayama");
  assert.equal(pack.areaName, "大倉山");
  assert.equal(JSON.parse((await get(guide, "/town-pack/okurayama/manifest.json")).body).version, pack.version);
  const file = pack.files.find((entry: { name: string }) => entry.name === "shops.json");
  assert.equal(JSON.parse((await get(guide, "/town-pack/shops.json?v=" + file.sha256)).body).length, 5);
  assert.doesNotMatch((await get(guide, "/shop-registry.js")).body, /127\.0\.0\.1|dev\.gemihub/);
  const sample = "sample.shops.example.org";
  const facts = JSON.parse((await get(guide, "/shop-public-facts.json")).body);
  for (const shop of catalog.slice(1)) {
    const base = "/s/" + shop.id + "/";
    assert.equal(shop.pageUrl, "https://" + sample + base);
    assert.ok(facts[shop.id].products.length > 0);
    for (const path of [base, base + "demo-photo.webp", base + "agent/agent-manifest.json",
      base + "agent/facts.json", base + "blogs", ...(shop.reservationEnabled ? [base + "reserve"] : [])]) {
      const result = await get(sample, path);
      assert.equal(result.status, 200, path + ": " + result.body.slice(0, 100));
    }
  }
  assert.equal((await get(sample, "/admin", "admin")).status, 404);
  assert.equal((await get(sample, "/api/public/akari/bookings", "admin")).status, 404);
  const date = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const booking = { date, time: "19:00", partySize: 2, name: "Sample guest", phone: "00000001111", message: "private input" };
  const url = "/api/public/akari/bookings";
  assert.equal((await get(sample, url, "", booking, origin, "POST")).status, 403);
  const response = await get(sample, url, "", booking, "https://" + sample, "POST");
  assert.equal(response.status, 200, response.body);
  assert.equal(JSON.parse(response.body).ok, true);
  assert.doesNotMatch(response.body, /Sample guest|00000001111|private input/);
  assert.deepEqual(await store.list("shop"), []);
  assert.deepEqual(await store.list("booking"), []);
  assert.match((await get(app, "/admin/town/", "admin")).body, /src="\/admin\/town\/admin.js"/);
  const { revision } = JSON.parse((await get(app, registry, "admin")).body);
  const shops = [{ id: "bookshop", name: "本屋", area: "大阪市北区中崎町", cuisine: "本", pageUrl: "https://book.example.org/" }];
  const data = { shops, revision };
  assert.equal((await get(app, registry, "admin", data, "https://outside.example.org")).status, 403);
  const saved = await get(app, registry, "admin", data);
  assert.equal(saved.status, 200, saved.body);
  assert.equal((await get(app, registry, "admin", data)).status, 409);
  assert.match((await get(guide, "/shop-registry.js")).body, /bookshop/);
  const restarted = await start(true);
  assert.deepEqual(JSON.parse((await restarted(guide, "/shops.json")).body).shops, shops);
  assert.deepEqual(JSON.parse((await restarted(guide, "/shop-public-facts.json")).body), {});
  assert.equal((await restarted(guide, "/api/mcp")).status, 200);
  assert.equal((await restarted(app, "/health")).status, 200);
});
