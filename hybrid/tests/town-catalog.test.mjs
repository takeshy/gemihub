import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { townCatalog } from "../scripts/town-catalog.mjs";
import { publicSnapshot } from "../scripts/town-pack.mjs";

test("operator publications survive restart and failed edits leave the last working version in place", async t => {
  const dir = await mkdtemp(join(tmpdir(), "town-catalog-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const catalog = townCatalog(dir);
  const [original] = await catalog.list();
  const bytes = await readFile(new URL("../offline/nakazaki.pmtiles", import.meta.url));
  const shops = [{ id: "one", pageUrl: "https://example.com/", coordinates: [130, 32] }];
  const input = { id:"second", name:"Second", revision:null, shopIds:["one"], mapBase64:bytes.toString("base64") };
  const publish = (input, check = async () => {}) => catalog.publish(input, shops, check);
  const published = await publish(input);
  assert.deepEqual(published.bounds, original.bounds);
  assert.deepEqual(await readFile(catalog.mapPath("second", published.map.sha256)), bytes);
  assert.deepEqual(await townCatalog(dir).get("second"), published);
  assert.equal(JSON.parse(publicSnapshot(shops, published))[0].coordinates, null);
  assert.deepEqual(JSON.parse(publicSnapshot([], published)), []);
  await assert.rejects(publish(input), {status:409});
  const update = { ...input, revision:published.revision, mapBase64:undefined };
  await assert.rejects(publish({...update, mapBase64:"aGVsbG8="}), /PMTiles/);
  await assert.rejects(publish({...update, shopIds:["withdrawn"]}), /公開中の店舗一覧/);
  await assert.rejects(publish(update, async () => { throw Error("Too large"); }), /Too large/);
  assert.deepEqual(await catalog.get("second"), published);
  const edits = await Promise.allSettled([publish(update), publish(update)]);
  assert.equal(edits.filter(result => result.status === "fulfilled").length, 1);
  assert.deepEqual(await catalog.get("nakazaki"), original);
});

test("stray catalog files are ignored and replaced maps are pruned", async t => {
  const { writeFile, mkdir, readdir } = await import("node:fs/promises");
  const dir = await mkdtemp(join(tmpdir(), "town-catalog-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, "admin/offline-towns"), { recursive: true });
  for (const name of ["Tenma.json", "backup.old.json"]) await writeFile(join(dir, "admin/offline-towns", name), "{}");
  const catalog = townCatalog(dir);
  assert.deepEqual((await catalog.list()).map(area => area.id), ["nakazaki"]);
  const bytes = await readFile(new URL("../offline/nakazaki.pmtiles", import.meta.url));
  const shops = [{ id: "one", pageUrl: "https://example.com/" }];
  let area = await catalog.publish({ id:"second", name:"Second", revision:null, shopIds:["one"], mapBase64:bytes.toString("base64") }, shops, async () => {});
  const first = area.map.sha256;
  async function republish(map, shopIds = []) {
    area = await catalog.publish({ id:"second", name:"Second", revision:area.revision, shopIds,
      mapBase64:map?.toString("base64") }, shops, async () => {});
  }
  const second = Buffer.concat([bytes, Buffer.from([0])]);
  await republish(second, ["one"]);
  await republish(); // Edit only the shop selection.
  await republish(second); // Upload the same map again.
  assert.deepEqual(await readFile(catalog.mapPath("second", first)), bytes);
  await republish(Buffer.concat([bytes, Buffer.from([1])]));
  const maps = await readdir(join(dir, "admin/offline-towns/second"));
  assert.equal(maps.length, 2);
  assert.ok(!maps.includes(first + ".pmtiles"));
  assert.ok(maps.includes(area.map.sha256 + ".pmtiles"));
});

test("the public homepage keeps working when an edited layout dropped the download controls", async () => {
  const { publicTownHomepage } = await import("../scripts/town-home.mjs");
  const towns = [{ id:"nakazaki", name:"Nakazakicho", revision:"initial", shopIds:null }, { id:"second", name:"Second", shopIds:["one"] }];
  const html = publicTownHomepage('<!doctype html><html lang="ja"><head></head><body><h1>Guide</h1></body></html>', towns[1], towns);
  assert.match(html, /town-links/);
  assert.match(html, /data-town-shops/);
  const label = publicTownHomepage('<!doctype html><html lang="ja"><head><title>x</title></head><body><div class="town-save"><p>x</p><button id="town-download"></button><a id="town-open"></a></div></body></html>', towns[1], towns);
  assert.match(label, /Secondをダウンロード/);
  const template = await readFile(new URL("../src/finder-page.html", import.meta.url), "utf8");
  assert.match(publicTownHomepage(template, towns[1], towns), /id="town-download"[^>]*>Download Second</);
});

test("the main guide keeps the full directory and survives a broken town catalog", async t => {
  const { writeFile } = await import("node:fs/promises");
  const { townPublisher } = await import("../scripts/town-publisher.mjs");
  const dir = await mkdtemp(join(tmpdir(), "town-publisher-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, "index.html"), '<!doctype html><html lang="en"><head><title>x</title></head><body><div class="town-save"><p>x</p><button id="town-download"></button><a id="town-open"></a></div></body></html>');
  await writeFile(join(dir, "shops.json"), JSON.stringify({ shops: [{ id:"near", coordinates:[135.505, 34.707] }, { id:"far", area:"Tokyo" }] }));
  let broken = false;
  const towns = [{ id:"nakazaki", name:"Nakazakicho", bounds:[135.499, 34.703, 135.511, 34.712], revision:"initial", shopIds:null }, { id:"second", name:"Second", shopIds:["far"] }];
  const catalog = { list: async () => { if (broken) throw SyntaxError("Unexpected end of JSON"); return structuredClone(towns); } };
  // The pack's shop rows (with demo coordinates filled in) decide the scoped list, not the raw shops.json.
  const packShops = [{ id:"near", coordinates:[135.505, 34.707] }, { id:"demo-pin", coordinates:[135.506, 34.708] }, { id:"far", area:"Tokyo" }];
  const serve = townPublisher({ site: dir, catalog, publishedShops: async () => packShops });
  async function get(path) {
    let status, body;
    const res = { writeHead: code => { status = code; }, end: bytes => { body = String(bytes); } };
    await serve({ method: "GET" }, res, new URL(path, "http://local.invalid"));
    return { status, body };
  }
  const main = await get("/");
  assert.equal(main.status, 200);
  assert.doesNotMatch(main.body, /data-town-shops/);
  assert.match(main.body, /town-links/);
  const second = await get("/?town=second");
  const link = second.body.match(/<a href="([^"]+)">Nakazakicho<\/a>/)[1];
  assert.equal(link, "/?town=nakazaki");
  assert.match((await get(link)).body, /data-town-shops="\[&quot;near&quot;,&quot;demo-pin&quot;\]"/);
  towns.pop();
  assert.match((await get(link)).body, /data-town-shops="\[&quot;near&quot;,&quot;demo-pin&quot;\]"/);
  towns[0] = {};
  assert.deepEqual(await get("/"), { status:200, body:await readFile(join(dir, "index.html"), "utf8") });
  assert.equal((await get(link)).status, 404);
  broken = true;
  const fallback = await get("/");
  assert.equal(fallback.status, 200);
  assert.doesNotMatch(fallback.body, /town-links/);
  await assert.rejects(get("/?town=second"));
});

test("a corrupt town record hides only that town and can be republished over", async t => {
  const { writeFile, mkdir } = await import("node:fs/promises");
  const dir = await mkdtemp(join(tmpdir(), "town-catalog-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, "admin/offline-towns"), { recursive: true });
  await writeFile(join(dir, "admin/offline-towns/tenma.json"), '{"id":"tenma",');
  const catalog = townCatalog(dir);
  assert.deepEqual((await catalog.list()).map(area => area.id), ["nakazaki"]);
  const [, broken] = await catalog.list({ includeBroken: true });
  assert.equal(broken.broken, true);
  const shops = [{ id: "one" }];
  const input = { id:"tenma", name:"Tenma", revision:broken.revision, shopIds:["one"] };
  await assert.rejects(catalog.publish(input, shops, async () => {}), /PMTiles 地図/);
  const bytes = await readFile(new URL("../offline/nakazaki.pmtiles", import.meta.url));
  const record = { id:"tenma", name:"Tenma", revision:"v1", shopIds:["one"], bounds:[135,34,136,35],
    map:{ size:bytes.length, sha256:"a".repeat(64) } };
  for (const invalid of [null, {}, { ...record, id:"other" }, { ...record, bounds:[135,35,136,34] },
    { ...record, map:null }, { ...record, shopIds:"one" }, { ...record, revision:"unreadable" }]) {
    await writeFile(join(dir, "admin/offline-towns/tenma.json"), JSON.stringify(invalid));
    await assert.rejects(catalog.get("tenma"));
  }
  assert.deepEqual((await catalog.list()).map(area => area.id), ["nakazaki"]);
  assert.equal((await catalog.list({ includeBroken:true }))[1].revision, broken.revision);
  const legacy = { ...record, bounds:(await catalog.get("nakazaki")).bounds, shopIds:["Shop_二"], map:null };
  const path = join(dir, "admin/offline-towns/tenma.json");
  await writeFile(path, JSON.stringify(legacy));
  assert.deepEqual(await catalog.get("tenma"), legacy);
  assert.equal((await catalog.list())[1].name, "Tenma");
  await writeFile(path, "{}");
  const repaired = await catalog.publish({ ...input, mapBase64: bytes.toString("base64") }, shops, async () => {});
  assert.deepEqual(await catalog.get("tenma"), repaired);
  await writeFile(path, JSON.stringify({ ...repaired, map:{ sha256:repaired.map.sha256 } }));
  assert.deepEqual(await catalog.get("tenma"), repaired, "recover a missing size from the published map");
});

test("republishing a town with its computed selection keeps it on the area rule", async t => {
  const dir = await mkdtemp(join(tmpdir(), "town-catalog-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const catalog = townCatalog(dir);
  const original = await catalog.get("nakazaki");
  const renamed = await catalog.publish({ id:"nakazaki", name:"Nakazaki", revision:original.revision, shopIds:null }, [], async () => {});
  assert.equal(renamed.shopIds, null);
  const later = [{ id:"new-shop", area:"中崎町" }];
  assert.deepEqual(JSON.parse(publicSnapshot(later, renamed)).map(shop => shop.id), ["new-shop"]);
  // A town that already has an explicit list cannot drop back to null.
  const chosen = await catalog.publish({ id:"nakazaki", name:"Nakazaki", revision:renamed.revision, shopIds:["new-shop"] }, later, async () => {});
  await assert.rejects(catalog.publish({ id:"nakazaki", name:"Nakazaki", revision:chosen.revision, shopIds:null }, later, async () => {}));
});
