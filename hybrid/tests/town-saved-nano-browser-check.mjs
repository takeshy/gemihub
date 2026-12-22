// Run against dev:hybrid. --real uses an explicitly prepared, disposable Chrome profile.
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const real = process.argv.includes("--real");
const base = process.env.FINDER_URL || "http://localhost:8088";
assert.ok(["localhost","127.0.0.1"].includes(new URL(base).hostname));
if (real) assert.ok(process.env.NANO_TEST_PROFILE, "Set NANO_TEST_PROFILE to a prepared test profile");
const profile = real ? process.env.NANO_TEST_PROFILE : await mkdtemp(join(tmpdir(), "town-nano-mock-"));
const options = real ? {
  channel: "chrome", headless: false, ignoreDefaultArgs: true,
  // Playwright's default switches disable Chrome's optimization-guide service.
  args: ["--remote-debugging-pipe", "--user-data-dir=" + profile, "--no-first-run",
    "--no-default-browser-check", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost", "about:blank"],
} : { ...(process.env.CHROMIUM_PATH && { executablePath:process.env.CHROMIUM_PATH }) };
const launch = () => chromium.launchPersistentContext(profile, options);
let context = await launch();
try {
  let page = await context.newPage();
  await context.route(url => /^https?:$/.test(url.protocol) && url.origin !== new URL(base).origin, route => route.abort());
  await page.goto(base);
  await page.locator("#town-download").click();
  const dialog = page.getByRole("dialog");
  const confirm = dialog.locator(".confirm");
  await dialog.getByText(/bytes/).waitFor();
  if (await confirm.isVisible()) await confirm.click();
  await dialog.locator(".saved").waitFor();
  await context.close();

  context = await launch();
  let state = "available";
  const calls = [];
  if (!real) {
    await context.exposeFunction("probeAvailability", () => state);
    await context.exposeFunction("runMockNano", async prompt => {
      calls.push(state);
      if (state === "fail") throw Error("Device execution failed");
      return JSON.stringify({ kind:JSON.stringify(prompt).includes("住所") ? "address" : "hours", ids:["akari"], day:"", time:"" });
    });
    await context.addInitScript(() => {
      Object.defineProperty(window, "LanguageModel", { configurable:true, value:{
        availability: async () => {
          const state = await window.probeAvailability();
          return state === "fail" ? "available" : state;
        },
        create: () => ({ prompt: window.runMockNano, destroy() {} }),
      } });
    });
  }
  await context.route(url => /^https?:$/.test(url.protocol) && url.origin !== new URL(base).origin, route => route.abort());
  page = await context.newPage();
  await page.goto(base);
  await page.locator("#town-open").waitFor();
  assert.equal(await page.locator("#as-of").count(), 0);
  if (!real) await page.evaluate(async () => {
    const {activePack, savedPath} = await import("/town-storage.js");
    const {cache} = await activePack();
    const rows = await (await cache.match(savedPath + "shops.json")).json();
    rows.find(s => s.id === "akari").address = "保存版限定のテスト住所";
    await cache.put(savedPath + "shops.json", Response.json(rows));
  });
  await page.waitForSelector('#ai-settings-open[data-device="ready"]', {timeout:60000});
  await page.locator("#ns-input").fill("Robata Akariの住所は？");
  await page.locator("#ns-send").click();
  const cachedReply = page.locator('#ns-msgs .ns-msg.bot[data-inference-source="ON_DEVICE"]').filter({hasText:"保存した店情報"});
  await cachedReply.waitFor({timeout:65000});
  const onlineResult = await cachedReply.innerText();
  assert.match(onlineResult, /Robata Akari/);
  assert.match(onlineResult, /日本時間時点/);
  if (!real) assert.match(onlineResult, /保存版限定のテスト住所/);
  await page.close();
  calls.length = 0;
  await context.setOffline(true);
  const wire = [];
  context.on("response", r => { if (/^https?:/.test(r.url()) && !r.fromServiceWorker()) wire.push(r.url()); });
  context.on("requestfailed", r => { if (/^https?:/.test(r.url())) wire.push(r.url()); });
  page = await context.newPage();
  const home = new URL("/", base).href;
  await page.goto(home);
  assert.equal(page.url(), home);
  await page.locator("#saved-qa").waitFor();
  assert.equal(calls.length, 0);
  async function ask(question) {
    await page.locator("#saved-question").fill(question);
    await page.getByRole("button", { name:"Send" }).click();
    await page.waitForFunction(() => !document.querySelector("#saved-qa button").disabled, undefined, {timeout:100000});
    return page.locator("#saved-qa output").innerText();
  }
  console.log("Readiness:", await page.evaluate(() => LanguageModel.availability({expectedInputs:[{type:"text",languages:["en","ja"]}],expectedOutputs:[{type:"text",languages:["en","ja"]}]})));
  const hours = await ask("Robata Akariの営業時間は？");
  assert.match(hours, /On-device · Gemini Nano/);
  assert.match(hours, /Robata Akari/);
  assert.match(hours, /17:00.*23:30/);
  const englishHours = await ask("What are Robata Akari’s opening hours?");
  assert.match(englishHours, /On-device · Gemini Nano/);
  assert.match(englishHours, /17:00.*23:30/);
  assert.doesNotMatch(englishHours, /[ぁ-んァ-ン]/u);
  let description, sunday, italian;
  if (real) {
    description = await ask("Trattoria Soleはどんな料理を出すお店？");
    assert.match(description,/On-device · Gemini Nano/);
    assert.match(description,/ピ[ザッ]|パスタ/);
    sunday = await ask("日曜の17時に営業予定のお店は？");
    assert.match(sunday, /17:00（日本時間）/);
    assert.match(sunday, /営業予定：Robata Akari/);
    assert.doesNotMatch(sunday, /Trattoria Sole|Canton Ryu/);
    italian = await ask("日曜の19時に営業予定のイタリア料理店は？");
    assert.match(italian, /19:00（日本時間）/);
    assert.match(italian, /営業予定：Trattoria Sole/);
    assert.doesNotMatch(italian, /Robata Akari|Canton Ryu/);
  } else {
    // Failure with working connectivity must also avoid any network fallback.
    await context.setOffline(false);
    state = "fail";
    assert.match(await ask("Robata Akariは何時から？"), /Couldn’t answer on this device/);
    assert.equal(await page.locator("#saved-question").inputValue(), "Robata Akariは何時から？");
    state = "available";
    await page.getByRole("button", { name:"Send" }).click();
    await page.getByText(/On-device · Gemini Nano · Saved guide/).waitFor();
    assert.equal(await page.locator("#saved-question").inputValue(), "");
    for (state of ["downloadable","downloading","unavailable"]) {
      assert.match(await ask("Robata Akariは何時から？"), /isn’t ready/);
    }
    assert.deepEqual(calls, ["available","available","fail","available"]);
  }
  await page.locator("#query").fill("Italian");
  await page.locator("#count").getByText("1 shop").waitFor();
  assert.deepEqual(wire, []);
  const evidence = { test: real ? "real-device" : "mocked-language-model", browser: context.browser().version(),
    checkedAt:new Date().toISOString(), onlineResult, offlineResult:hours, ...(description && {description, sunday, italian}), network:wire };
  await mkdir("test-results",{recursive:true});
  await writeFile("test-results/saved-nano-" + evidence.test + ".json", JSON.stringify(evidence,null,2)+"\n");
  console.log(JSON.stringify(evidence));
} finally {
  await context.close();
  if (!real) await rm(profile, { recursive:true, force:true });
}
