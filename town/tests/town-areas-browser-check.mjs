// Publish from the operator UI into a disposable catalog and browse it on the shared town guide.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
import { bytesToHeader } from "pmtiles";
import { chromium } from "playwright";
import { createAdminServer } from "../admin/server.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const data = await mkdtemp(join(tmpdir(), "hybrid-multiple-towns-"));
let admin, child, browser;
try {
  await symlink(join(root, "site"), join(data, "site"), process.platform === "win32" ? "junction" : "dir");
  const portProbe = createServer().listen(0, "127.0.0.1");
  await once(portProbe, "listening");
  const port = portProbe.address().port;
  await new Promise(resolve => portProbe.close(resolve));
  const origin = "http://127.0.0.1:" + port;
  child = spawn(process.execPath, ["--import", "tsx", "scripts/serve.mjs", "--port", String(port)], { cwd: root,
    env: { PATH: process.env.PATH, PARENT_ROOT: data, SHOP_ADMIN_ORIGIN: origin }, stdio: ["ignore", "pipe", "inherit", "ipc"] });
  await Promise.race([once(child.stdout, "data"), once(child, "exit").then(() => { throw Error("Town guide exited"); })]);
  assert.equal((await fetch(origin + "/healthz")).status, 200);
  admin = createAdminServer({ root: data, auth: null, locale: "en", finderUrl: origin });
  admin.listen(0, "127.0.0.1");
  await once(admin, "listening");
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const operator = await browser.newPage();
  operator.on("pageerror", error => console.error("Admin", error.message));
  operator.on("response", response => { if (response.status() >= 400) console.error(response.status(), response.url()); });
  await operator.goto("http://127.0.0.1:" + admin.address().port + "/");
  const edit = operator.locator("#town-form");
  await operator.locator("#offline-towns").waitFor({ timeout: 10000 }).catch(async error => {
    console.error(await operator.locator("#message").textContent());
    throw error;
  });
  assert.equal(await edit.locator("#town-public-link").getAttribute("href"), origin + "/?town=okurayama");
  await operator.locator("#town-select").selectOption("");
  await edit.locator("[name=townId]").fill("test-walk");
  await edit.locator("[name=townName]").fill("Test Walk");
  const mapPath = process.argv[2] || join(root, "offline/okurayama.pmtiles");
  const header = bytesToHeader(Uint8Array.from((await readFile(mapPath)).subarray(0, 127)).buffer);
  await edit.locator("[name=townMap]").setInputFiles(mapPath);
  await edit.getByLabel("炉端 灯").check();
  async function publish() {
    const result = operator.waitForResponse(r => r.url().endsWith("/api/offline-towns") && r.request().method() === "PUT");
    await edit.getByRole("button", { name: "Publish town guide" }).click();
    const response = await result;
    assert.equal(response.status(), 200, await response.text());
    await edit.getByText("Town guide published.").waitFor();
  }
  await publish();
  const home = await edit.locator("#town-public-link").getAttribute("href");
  assert.equal(home, origin + "/?town=test-walk");
  const pack = await (await fetch(origin + "/town-pack/test-walk/manifest.json")).json();
  assert.deepEqual(pack.bounds, [header.minLon, header.minLat, header.maxLon, header.maxLat]);
  const visitors = await browser.newContext();
  await visitors.route(url => ![origin,"null"].includes(url.origin), route => route.abort());
  const page = await visitors.newPage();
  async function download(url, update = false) {
    await page.goto(url);
    await page.locator("#town-download").click();
    const dialog = page.getByRole("dialog");
    if (update) await dialog.getByText(/更新版があります/).waitFor();
    await dialog.getByRole("button", {name:"ダウンロードを開始"}).click();
    await dialog.getByText(/すべてのファイルを照合/).waitFor();
    await dialog.locator(".close").click();
  }
  await download(origin);
  await download(home);
  assert.equal(await page.locator("#shop-count").textContent(), "1");
  const facts = await page.evaluate(async () => (await (await import("/town-storage.js")).readSavedTown()).shops);
  assert.deepEqual(facts.map(shop => shop.id), ["akari"]);
  const original = origin + "/saved/okurayama/", extra = origin + "/saved/test-walk/";
  async function checkSaved(url, count) {
    await page.goto(url);
    await page.locator("#as-of").getByText(/Shop information as of/).waitFor();
    await page.locator("#count").getByText(new RegExp("^" + count + " shop")).waitFor();
    await page.locator(".maplibregl-canvas").waitFor();
  }
  await page.goto("about:blank");
  const wire = [];
  const audit = response => {
    if (response.url().startsWith(origin) && !response.fromServiceWorker()) wire.push(response.url());
  };
  page.on("response", audit);
  await checkSaved(extra, 1);
  await page.locator("#query").fill("炉端");
  await page.locator("#shop-list summary").click();
  await page.locator(".maplibregl-ctrl-zoom-in").click();
  assert.deepEqual(wire, []);
  page.off("response", audit);
  await visitors.setOffline(true);
  await checkSaved(home, 1);
  assert.equal(await page.locator("#online").getAttribute("href"), "/?town=test-walk");
  await checkSaved(original, 3);
  await visitors.setOffline(false);
  const map = await readFile(mapPath);
  await edit.locator("[name=townMap]").setInputFiles({ name:"updated.pmtiles", mimeType:"application/octet-stream",
    buffer:Buffer.concat([map, Buffer.from([0])]) });
  await publish();
  await edit.getByLabel("トラットリア ソーレ").check();
  await publish();
  const previousMap = pack.files.find(file => file.name.endsWith(".pmtiles"));
  const pinned = await fetch(origin + "/town-pack/test-walk/" + previousMap.name + "?v=" + previousMap.sha256);
  assert.equal(pinned.status, 200);
  assert.deepEqual(Buffer.from(await pinned.arrayBuffer()), map);
  await download(home, true);
  await visitors.setOffline(true);
  await checkSaved(extra, 2);
  page.once("dialog", d => d.accept());
  await page.locator("#remove").click();
  await page.getByRole("heading", {name:"No saved guide yet."}).waitFor();
  await checkSaved(original, 3);
  console.log("Published two independent guides, reopened each offline, updated and removed the second guide, and reopened Okurayama.");
} finally {
  await browser?.close();
  if (admin) await new Promise(resolve => admin.close(resolve));
  if (child && child.exitCode === null) { const exit = once(child, "exit"); child.disconnect(); await exit; }
  await rm(data, { recursive: true, force: true });
}
