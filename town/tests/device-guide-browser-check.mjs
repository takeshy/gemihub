// Run against the local town guide. No model download, cloud account or key needed.
import assert from "node:assert/strict";
import { chromium, expect } from "playwright/test";

const base = new URL(process.env.FINDER_URL || "http://localhost:8090");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH && { executablePath: process.env.CHROMIUM_PATH }) });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const requests = [];
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => requests.push([request.url(), request.postData()]));
    await page.route(url => url.origin !== base.origin, route => route.abort());
    await page.addInitScript(() => {
      window.modelState = "downloadable";
      window.deviceCalls = [];
      Object.defineProperty(window, "LanguageModel", { configurable: true, value: {
        availability: async () => window.modelState,
        create: async () => {
          window.modelState = "available";
          return {
            destroy() {},
            async prompt(prompt) {
              window.deviceCalls.push(prompt);
              if (window.failModel) throw new Error("model stopped");
              return JSON.stringify({ kind: "address", ids: ["akari"], day: "", time: "" });
            },
          };
        },
      } });
    });
    await page.goto(base.href);
    await page.locator("#ai-settings-open:not([disabled])").waitFor();
    await expect(page.locator("#guide-online")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#ai-setup-dialog")).toBeHidden();
    await expect(page.locator("#town-download")).toBeVisible();
    await page.locator("#guide-device").click();
    await page.locator("#device-prepare").click();
    await page.locator("#device-question").fill("炉端 灯の住所は？ local-only-783");
    await page.locator("#device-form button").click();
    await expect(page.locator("#device-answer")).toContainText("神奈川県横浜市港北区大倉山");
    assert.match(await page.evaluate(() => window.deviceCalls[0]), /local-only-783/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ path: `test-results/town-device-${width}.png` });
    await page.evaluate(() => { window.failModel = true; });
    await page.locator("#device-form button").click();
    await expect(page.locator("#device-answer")).toContainText("端末内で回答できませんでした");
    await page.locator("#guide-online").click();
    await expect(page.locator("#ns-input")).toBeVisible();
    await page.evaluate(() => { window.modelState = "unavailable"; });
    await page.locator("#guide-device").click();
    await expect(page.locator("#device-status")).toContainText("利用できません");
    await expect(page.locator("#device-form")).toBeHidden();
    await page.locator("#guide-online").click();
    assert.ok(!JSON.stringify(requests).includes("local-only-783"));
    assert.deepEqual(errors, []);
    console.log(`Town ${width}px passed with a simulated device. No question sent to the server.`);
    await page.close();
  }
} finally { await browser.close(); }
