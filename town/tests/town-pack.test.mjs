import test from "node:test";
import assert from "node:assert/strict";
import { hoursAt, scheduleText, tokyoDateTime } from "../offline/hours.js";
import { publicSnapshot, fileEntry, manifest, livePack } from "../scripts/town-pack.mjs";

const shop = { id: "sample", name: "公開店", area: "中崎町", cuisine: "喫茶", coordinates: [135.505,34.707],
  privateNote: "PRIVATE", products: ["PRIVATE"], pageUrl: "https://example.org/",
  hours: { regular: "17:00 – 02:00", closedWeekdays: [1], closedDates: ["2026-11-29"],
    specialDays: [{ date: "2026-12-01", start: "10:00", end: "15:00", staff: "PRIVATE" }] } };

test("public snapshot limits fields and area and keeps undated/unlocated entries searchable", () => {
  const bytes = publicSnapshot([shop, { ...shop, id: "missing", coordinates: null },
    { ...shop, id: "away", coordinates: [130,35] }, { ...shop, id: "other town", area: "Tokyo", coordinates: null }]);
  assert.equal(bytes.includes("PRIVATE"), false);
  const rows = JSON.parse(bytes);
  assert.deepEqual(rows.map(s => s.id), ["sample","missing"]);
  assert.equal(rows[1].coordinates, null);
  assert.match(scheduleText(rows[0]), /2026-11-29 休業/);
});

test("Tokyo day rollover, overnight hours, closures, special hours and unknown hours", () => {
  const [row] = JSON.parse(publicSnapshot([shop]));
  assert.equal(tokyoDateTime(new Date("2026-11-28T15:30:00Z")), "2026-11-29T00:30");
  for (const [time, state] of [
    ["2026-11-28T00:30","営業予定"], ["2026-11-28T02:00","営業時間外"],
    ["2026-11-29T00:30","休業"], ["2026-11-29T18:00","休業"], ["2026-11-30T18:00","休業"],
    ["2026-12-01T10:00","営業予定"], ["2026-12-01T18:00","営業時間外"],
    ["2026-12-02T01:00","営業時間外"],
  ]) assert.equal(hoursAt(row,time),state,time);
  const [unknown] = JSON.parse(publicSnapshot([{ ...shop, hours: { regular: "未定", closedDates: ["2026-11-29"] } }]));
  assert.equal(hoursAt(unknown,"2026-11-28T12:00"), "不明");
  assert.equal(hoursAt(unknown,"2026-11-29T12:00"), "休業");
});

test("same release is stable, withdrawal changes version, an in-flight download retains its bytes", async () => {
  let shops = [shop];
  const entry = fileEntry("shops.json", publicSnapshot(shops));
  const handler = livePack(manifest([entry], "2026-11-30T01:00:00Z"), async () => shops);
  async function get(path) {
    const res = { writeHead(status) { this.status = status; }, end(body) { this.body = body; } };
    await handler({ method: "GET" },res,new URL(path,"https://example.org"));
    assert.equal(res.status,200);
    return JSON.parse(res.body);
  }
  const path = "/town-pack/manifest.json";
  const first = await get(path);
  assert.deepEqual(await get(path), first);
  shops = [];
  const removed = await get(path);
  assert.notEqual(removed.version,first.version);
  assert.equal((await get("/town-pack/shops.json?v=" + entry.sha256))[0].name,shop.name);
  assert.deepEqual(await get("/town-pack/shops.json?v=" + removed.files[0].sha256),[]);
});

test("a published layout and its assets are part of the versioned offline homepage", async t => {
  const { mkdtemp, readFile, writeFile, mkdir, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { savedHomepage } = await import("../scripts/town-home.mjs");
  const dir = await mkdtemp(join(tmpdir(), "town-home-"));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const image = "a".repeat(64) + ".webp";
  const design = "design-" + "a".repeat(20) + ".css";
  const template = await readFile(new URL("../src/finder-page.html", import.meta.url), "utf8");
  await mkdir(join(dir, "media"));
  await writeFile(join(dir, "media/town-guide.webp"), "town photo");
  await mkdir(join(dir, "page-images"));
  await writeFile(join(dir, "page-images", image), "artwork");
  await writeFile(join(dir, design), ".hero { color: navy }");
  const html = template.replace("</head>", '<link rel="stylesheet" href="./' + design + '"></head>')
    .replace('<h1 id="hero-title">', '<img src="./page-images/' + image + '"><img src="https://example.org/test.jpg"><h1 id="hero-title">');
  await writeFile(join(dir, "index.html"), html);
  const snapshot = await savedHomepage(dir);
  assert.match(snapshot.toString(), /\.hero \{ color: navy \}/);
  assert.match(snapshot.toString(), /data:image\/webp;base64,YXJ0d29yaw==/);
  assert.match(snapshot.toString(), /data:image\/webp;base64,dG93biBwaG90bw==/);
  assert.match(snapshot.toString(), /id="hero-title"/);
  assert.doesNotMatch(snapshot.toString(), /example\.org|\.\/site\.js|shop-genre|datetime-local|<iframe/);

  const serve = livePack(manifest([fileEntry("index.html", snapshot), fileEntry("shops.json", publicSnapshot([]))],
    "2026-11-30T00:00:00Z"), async () => [], () => savedHomepage(dir));
  async function get(path) {
    const res = {writeHead(status) { assert.equal(status, 200); }, end(bytes) { this.bytes = bytes; }};
    await serve({method:"GET"}, res, new URL(path, "https://example.org"));
    return res.bytes;
  }
  const first = JSON.parse(await get("/town-pack/manifest.json"));
  await writeFile(join(dir, "index.html"), html.replace('id="hero-title"', 'id="hero-title" class="revised"'));
  const next = JSON.parse(await get("/town-pack/manifest.json"));
  assert.notEqual(first.version, next.version);
  assert.deepEqual(await get("/town-pack/index.html?v=" + first.files[0].sha256), snapshot);
});
