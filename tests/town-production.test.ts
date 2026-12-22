import assert from "node:assert/strict";
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { createApp } from "../server/app.ts";
import { digest } from "../server/auth.ts";
import { Store } from "../server/store.ts";
import { createTown } from "../server/town.ts";

test("the production guide shares only the operator's published directory, across restarts", async t => {
  const app = "app.example.org", guide = "town.shops.example.org", origin = "https://" + app;
  const operator = "town-admin@example.org";
  const settings = { APP_ORIGIN: origin, SITE_DOMAIN: "shops.example.org", ADMIN_EMAILS: operator };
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
      new Promise<{ status: number; body: string; location?: string }>((resolve, reject) => {
        const req = request({ host: "127.0.0.1", port, path, method,
          headers: { Host: host, Origin: source, Cookie: "gemihub_session=" + session, "Content-Type": "application/json" },
        }, res => {
          let body = "";
          res.setEncoding("utf8");
          res.on("data", chunk => { body += chunk; });
          res.on("end", () => resolve({ status: res.statusCode!, body, location: res.headers.location }));
        });
        req.on("error", reject);
        req.end(data ? JSON.stringify(data) : undefined);
      });
  }
  const blank = await start();
  assert.deepEqual(JSON.parse((await blank(guide, "/shops.json")).body).shops, []);
  const get = await start(true);
  const registry = "/admin/town/api/shops";
  assert.equal((await get(app, "/town/?town=nakazaki")).location, "https://" + guide + "/?town=nakazaki");
  assert.equal((await get(app, registry)).status, 404);
  assert.equal((await get(app, registry, "owner")).status, 404);
  assert.equal((await get(guide, registry, "admin")).status, 404);
  assert.equal((await get(guide, "/admin/cache.json")).status, 404);
  const page = await get(guide, "/");
  assert.equal(page.status, 200, page.body.slice(0, 200));
  assert.match(page.body, /id="guide-device"/);
  assert.match(page.body, /id="town-download"/);
  assert.equal((await get(guide, "/runtime/index.js")).status, 200);
  const catalog = JSON.parse((await get(guide, "/shops.json")).body).shops;
  assert.deepEqual(catalog.map((shop: { name: string }) => shop.name),
    ["Num05", "炉端 灯", "トラットリア ソーレ", "広東 龍", "文具と器 こまど"]);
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
