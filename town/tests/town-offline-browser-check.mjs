// Run after build:finder against dev:town. Use a disposable browser profile.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { fileEntry, manifest } from "../scripts/town-pack.mjs";

const base = process.env.FINDER_URL || "http://localhost:8090";
assert.ok(["localhost","127.0.0.1"].includes(new URL(base).hostname));
const home = new URL("/", base).href;
const saved = new URL("/saved/okurayama/",base).href;
const profile = await mkdtemp(join(tmpdir(),"hybrid-town-"));
const viewport = { width: 412, height: 820 };
async function launch() {
  return chromium.launchPersistentContext(profile, { viewport, timezoneId: "America/Los_Angeles",
    ...(process.env.CHROMIUM_PATH && { executablePath: process.env.CHROMIUM_PATH }),
    args: ["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"] });
}
let context = await launch();
let page = context.pages()[0];
const button = name => page.getByRole("button",{ name,exact:true });
const dialog = () => page.getByRole("dialog");
async function install() {
  await button("大倉山をダウンロード").click();
  await dialog().getByText(/バイト/).waitFor();
  return dialog().getByRole("button",{ name:"ダウンロードを開始" }).click();
}
async function closeDialog() {
  await dialog().locator(".close").click();
}
async function pinAndBasemap() {
  const canvas = page.locator(".maplibregl-canvas");
  const image = await canvas.screenshot();
  const { pin, labelPixels, parkPixels } = await page.evaluate(async encoded => {
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let pin, labelPixels = 0, parkPixels = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i+1], b = data[i+2];
      if (r === 160 && g === 61 && b === 35) pin = { x: (i/4) % canvas.width, y: Math.floor(i/4/canvas.width) };
      if (r >= 45 && r <= 115 && g-r > 14 && b-g >= 3 && b-g < 16) labelPixels++;
      if (r === 198 && g === 222 && b === 195) parkPixels++;
    }
    return { pin, labelPixels, parkPixels };
  }, image.toString("base64"));
  assert.ok(pin && labelPixels && parkPixels, `Rendered pin, place label and base geometry: ${JSON.stringify({pin,labelPixels,parkPixels})}`);
  await canvas.click({position:pin});
  await page.locator("details[open]").first().waitFor();
}
try {
  const external = url => ![new URL(base).origin,`http://127.0.0.1:${process.env.SHOP_PORT || 8092}`,"null"].includes(url.origin);
  await context.route(external, route => route.abort());
  const beforeConfirmation = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname.startsWith("/town-pack/")) beforeConfirmation.push(new URL(request.url()).pathname);
  });
  await page.goto(base);
  const hero = await page.locator(".town-hero").screenshot();
  const heading = await page.locator("h1").innerText();
  assert.deepEqual(beforeConfirmation, []);
  await page.evaluate(() => Object.defineProperty(navigator,"connection",{ configurable:true,value:{type:"cellular"} }));
  await button("大倉山をダウンロード").click();
  await dialog().getByText(/モバイル通信を検出/).waitFor();
  await dialog().getByText(/バイト/).waitFor();
  await closeDialog();
  assert.deepEqual(beforeConfirmation, ["/town-pack/manifest.json"]);
  // Same-length corruption during the first install must never publish the pointer.
  await page.route("**/town-pack/map.pmtiles?*",async route => {
    const result = await route.fetch();
    const bytes = Buffer.from(await result.body()); bytes[0] ^= 1;
    await route.fulfill({ response:result,body:bytes });
  });
  await install();
  await dialog().getByText(/保存できませんでした/).waitFor();
  assert.equal(await page.evaluate(() => caches.has("gemihub:town:okurayama:state")),false);
  await closeDialog();
  await page.unroute("**/town-pack/map.pmtiles?*");
  await install();
  await dialog().getByText("すべてのファイルを照合し、保存しました。").waitFor();
  assert.equal(await dialog().getByRole("link", {name:"保存した街を開く"}).getAttribute("href"), "/saved/okurayama/");
  await closeDialog();
  await page.reload();
  await page.locator("#town-open").waitFor();
  await button("更新を確認").waitFor();
  assert.equal((await page.locator("#town-saved-status").innerText()).trim(), "保存済み");
  assert.equal(page.url(), home);
  assert.equal(await page.locator("#as-of").count(), 0);
  await page.getByRole("link",{name:"保存した街を開く"}).click();
  await page.locator("#as-of").waitFor();
  assert.equal(page.url(), saved);
  await context.close();

  // Full browser restart with the same profile. Only SW-fulfilled HTTP responses are local.
  context = await launch();
  await context.route(external, route => route.abort());
  await context.setOffline(true);
  page = context.pages()[0];
  await page.goto(home);
  assert.equal(page.url(), home);
  await page.locator("#count").getByText("3 shops").waitFor();
  assert.equal(await page.locator("h1").innerText(), heading);
  assert.equal(await page.locator(".town-hero-photo img").evaluate(img => img.complete && img.naturalWidth > 0), true);
  const savedHero = await page.locator(".town-hero").screenshot();
  await mkdir("test-results", {recursive:true});
  await writeFile("test-results/town-hero-online.png", hero);
  await writeFile("test-results/town-hero-saved.png", savedHero);
  // A sticky status line can shift screenshot boundaries by a fraction of a CSS pixel.
  const preview = img => sharp(img).resize(64, 64, { fit:"fill" }).removeAlpha().raw().toBuffer();
  const [onlinePixels, savedPixels] = await Promise.all([preview(hero), preview(savedHero)]);
  const difference = onlinePixels.reduce((sum, value, i) => sum + Math.abs(value - savedPixels[i]), 0);
  assert.ok(difference / onlinePixels.length < 3, "Town homepage hero matches the online design");
  assert.equal(await page.locator("#when,#only-open,#shop-genre").count(), 0);
  await page.locator(".maplibregl-ctrl-zoom-in").waitFor();
  await page.waitForTimeout(1000);
  await pinAndBasemap();
  await page.locator("details[open] button").last().click();
  await page.getByText("Couldn’t connect. You’re still viewing the saved guide.").waitFor();
  assert.equal(context.pages().length,1);
  await page.getByRole("link", {name:"Back to town guide"}).click();
  await page.locator("#back-status").getByText("Couldn’t connect. You’re still viewing the saved guide.").waitFor();
  assert.equal(context.pages().length,1);

  await context.setOffline(false);
  // Network loss can happen even when the browser still reports connectivity.
  const worker = context.serviceWorkers().find(w => new URL(w.url()).pathname === "/town-sw.js");
  await worker.evaluate(() => {
    const fetchOnline = self.fetch.bind(self);
    self.homeAttempts = 0;
    self.fetch = (request, options) => {
      if (request.url !== self.location.origin + "/") return fetchOnline(request, options);
      self.homeAttempts++;
      if (self.homeAttempts === 1) return Promise.reject(new TypeError("Failed to fetch"));
      return new Promise((_, reject) => options.signal.addEventListener("abort", () => reject(options.signal.reason)));
    };
    self.restoreFetch = () => { self.fetch = fetchOnline; };
  });
  await page.goto(home);
  await page.locator("#count").getByText("3 shops").waitFor();
  assert.equal(await worker.evaluate(() => self.homeAttempts), 1);
  assert.equal(page.url(), home);
  // A connected but unresponsive server must give way to the saved guide, too.
  await page.reload({timeout:15000});
  await page.locator("#count").getByText("3 shops").waitFor();
  assert.equal(await worker.evaluate(() => self.homeAttempts), 2);
  await worker.evaluate(() => self.restoreFetch());
  await page.reload();
  await page.locator("#town-open").waitFor();
  assert.equal(await page.locator("#as-of").count(), 0);
  // End the online document's requests before measuring a fresh saved navigation.
  await page.close();
  page = await context.newPage();
  const wire = [], responses = [];
  const audit = response => {
    if (!/^https?:/.test(response.url())) return;
    responses.push({ url:response.url(), status:response.status(), fromServiceWorker:response.fromServiceWorker() });
    if (!response.fromServiceWorker()) wire.push(response.url());
  };
  const failed = request => { if (/^https?:/.test(request.url())) wire.push(request.url()); };
  context.on("response", audit); context.on("requestfailed", failed);
  await page.goto(saved);
  assert.equal(page.url(), saved);
  await page.locator("#as-of").getByText(/Shop information as of/).waitFor();
  await page.waitForTimeout(750);
  await pinAndBasemap();
  await page.locator(".maplibregl-ctrl-zoom-in").click();
  await page.locator("#query").fill("イタリアン");
  await page.locator("#count").getByText("1 shop").waitFor();
  await page.locator("#shop-list summary").click();
  assert.equal(await page.locator("#shop-list h3").textContent(),"トラットリア ソーレ");
  assert.ok(await page.locator("details[open] .hours").isVisible());
  await page.waitForTimeout(600);
  const auditLog = { browser: context.browser()?.version(), platform: process.platform, checkedAt: new Date().toISOString(),
    operations: ["explicit saved navigation", "map pin", "zoom", "shop details", "search"], responses, network:wire };
  await mkdir("test-results", { recursive:true });
  await writeFile(`test-results/offline-town-network-${process.platform}.json`, JSON.stringify(auditLog,null,2) + "\n");
  assert.ok(responses.some(r => r.url === saved && r.fromServiceWorker));
  assert.deepEqual(wire,[]);
  console.log("Offline restart, raster labels, pins and search passed. Connected saved navigation, zoom and filtering: 0 network responses or failed requests.");
  context.off("response",audit); context.off("requestfailed",failed);
  await page.getByRole("link", {name:"Back to town guide"}).click();
  await page.waitForURL("**/?online=1");
  await page.locator("#town-open").waitFor();
  assert.equal(context.pages().length, 1);
  assert.equal(await page.locator("#as-of").count(), 0);
  await page.getByRole("link", {name:"保存した街を開く"}).click();
  await page.locator("#as-of").waitFor();
  assert.equal(page.url(), saved);
  await page.locator("#query").fill("イタリアン");
  await page.locator("#shop-list summary").click();

  // The visitor's reservation action opens the live storefront, without sending a booking.
  const onlineTab = context.waitForEvent("page");
  await button("Book online").click();
  const tab = await onlineTab;
  await tab.waitForURL("**/s/trattoria-sole/reserve");
  await tab.close();
  await button("Check for updates").click();
  await dialog().getByText("Your saved guide is up to date.").waitFor();
  await closeDialog();

  // Advertise a new version, then inject a storage failure during staging.
  const currentVersion = () => page.evaluate(async () => (await (await (await caches.open("gemihub:town:okurayama:state")).match("/saved/okurayama/active")).json()).pack.version);
  const old = await currentVersion();
  const previous = await (await fetch(new URL("/town-pack/manifest.json",base))).json();
  const previousShops = previous.files.find(f => f.name === "shops.json");
  const rows = await (await fetch(new URL("/town-pack/shops.json?v=" + previousShops.sha256,base))).json();
  const updateBytes = Buffer.from(JSON.stringify(rows.slice(1)));
  const changed = fileEntry("shops.json", updateBytes);
  const updated = manifest(previous.files.map(f => f.name === changed.name ? changed : f), new Date().toISOString());
  await context.route("**/town-pack/manifest.json", route => route.fulfill({ json:updated }));
  const updatedShopUrl = "**/town-pack/shops.json?v=" + changed.sha256;
  await context.route(updatedShopUrl, route => route.fulfill({ contentType:"application/json",body:updateBytes }));
  // A corrupt file in an update must not replace the installed pack, either.
  await context.route("**/town-pack/map.pmtiles?*", route => route.fulfill({body:"broken"}));
  await button("Check for updates").click();
  await dialog().getByRole("button",{name:"Start download"}).click();
  await dialog().getByText(/Could not save the guide/).waitFor();
  assert.equal(await currentVersion(),old);
  await closeDialog();
  await context.unroute("**/town-pack/map.pmtiles?*");
  await page.evaluate(() => {
    const put = Cache.prototype.put;
    Cache.prototype.put = function(key,response) {
      if (String(key).endsWith("viewer.js")) throw new DOMException("Full","QuotaExceededError");
      return put.call(this,key,response);
    };
  });
  await button("Check for updates").click();
  await dialog().getByRole("button",{name:"Start download"}).click();
  await dialog().getByText("There is not enough free space on this device.").waitFor();
  assert.equal(await currentVersion(),old);
  await closeDialog();
  await page.reload();
  await page.locator("#count").getByText("3 shops").waitFor();
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const request = page.waitForRequest("**/town-pack/viewer.js?*");
  await context.route("**/town-pack/viewer.js?*",async route => { await gate; await route.abort().catch(() => {}); });
  await button("Check for updates").click();
  await dialog().getByRole("button",{name:"Start download"}).click();
  await request;
  await closeDialog(); release();
  assert.equal(await currentVersion(),old);
  await context.unroute("**/town-pack/viewer.js?*");
  await button("Check for updates").click();
  await dialog().getByRole("button",{name:"Start download"}).click();
  await dialog().getByText("All files verified. Your town guide is saved.").waitFor();
  assert.notEqual(await currentVersion(),old);
  await closeDialog();
  await page.locator("#count").getByText("2 shops").waitFor();
  assert.equal(await page.locator("#shop-akari").count(),0);
  page.once("dialog",d=>d.accept());
  await button("Remove from device").click();
  await page.getByRole("heading",{name:"No saved guide yet."}).waitFor();
  assert.equal(page.url(), saved);
  await context.unroute("**/town-pack/manifest.json");
  await page.goto(base);
  await install();
  await dialog().getByText("すべてのファイルを照合し、保存しました。").waitFor();
  // Model a previously installed viewer whose registration only covers its saved URL.
  await page.evaluate(async () => {
    const old = await navigator.serviceWorker.register("/saved/okurayama/sw.js");
    const worker = old.installing || old.waiting || old.active;
    if (worker.state !== "activated") await new Promise(resolve => {
      worker.addEventListener("statechange", () => { if (worker.state === "activated") resolve(); });
    });
    const home = await navigator.serviceWorker.getRegistration("/");
    if (!home || !await home.unregister()) throw Error("Missing root registration");
  });
  await page.goto("about:blank");
  await page.goto(base, {waitUntil:"commit"});
  await page.locator("#town-open").waitFor();
  assert.equal(await page.locator("#as-of").count(), 0);
  await page.evaluate(() => navigator.serviceWorker.ready.then(reg => reg.scope));
  await context.setOffline(true);
  await page.goto(new URL("/?online=1",base).href);
  await page.locator("#count").getByText("3 shops").waitFor();
  await page.goto(saved);
  await page.locator("#count").getByText("3 shops").waitFor();
  assert.equal(page.url(), saved);
  // Before Okurayama became the default, the saved viewer interpreted "/" as a different town.
  await page.evaluate(async () => {
    const cache = await caches.open("gemihub:town:okurayama:state");
    const key = "/saved/okurayama/active";
    const state = await (await cache.match(key)).json();
    delete state.pack.defaultAreaId;
    await cache.put(key, Response.json(state));
  });
  await page.goto(home);
  await page.locator("#count").getByText("3 shops").waitFor();
  assert.equal(page.url(), saved);
  await context.setOffline(false);
  // Browser eviction of a required file invalidates the entire saved pack.
  await page.evaluate(async () => {
    const state = await (await (await caches.open("gemihub:town:okurayama:state")).match("/saved/okurayama/active")).json();
    await (await caches.open(state.name)).delete("/saved/okurayama/viewer.css");
  });
  await page.goto(saved);
  await page.getByRole("heading",{name:"No saved guide yet."}).waitFor();
  await context.setOffline(true);
  await page.goto(home);
  await page.getByRole("heading",{name:"No saved guide yet."}).waitFor();
  await context.setOffline(false);
  await page.goto(base);
  await button("大倉山をダウンロード").waitFor();
  console.log("Initial corruption, quota failure, interrupted update, activation, deletion, re-save, eviction and explicit online reservation link passed.");
} finally {
  await context.close();
  await rm(profile,{ recursive:true,force:true });
}
