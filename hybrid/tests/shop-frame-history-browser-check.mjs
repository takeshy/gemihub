// Run against the Hybrid guide. The preceding website is a local browser fixture.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const guide = new URL("/?lang=en#shops", process.env.FINDER_URL || "http://localhost:8088").href;
const shop = new URL(guide);
shop.searchParams.set("shop", "trattoria-sole");
shop.searchParams.set("view", "shop");
const previous = "https://previous.example/";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    page.setDefaultTimeout(15000);
    await page.route(previous, route => route.fulfill({ contentType: "text/html", body: '<title>Previous website</title>' }));
    const frame = page.frameLocator("#shop-page-frame");
    const openShop = page.locator(".shop-card").filter({ has: page.getByRole("heading", { name: "Trattoria Sole" }) }).getByRole("button", { name: "Open shop", exact: true });
    const waitForGuide = async () => {
      await page.waitForURL(guide);
      await page.waitForSelector('body[data-shop-view="closed"]');
      await openShop.waitFor();
    };
    const waitForShop = async () => {
      await page.waitForURL(shop.href);
      await frame.getByRole("heading", { name: "Trattoria Sole", exact: true }).first().waitFor();
    };

    await page.goto(previous);
    await page.goto(guide);
    await waitForGuide();
    await openShop.click();
    await waitForShop();
    await page.goBack();
    await waitForGuide();
    assert.ok(await openShop.evaluate(button => button === document.activeElement));
    await page.goForward();
    await waitForShop();

    await page.reload();
    await waitForShop();
    await page.goBack();
    await waitForGuide();
    await page.goForward();
    await waitForShop();
    await frame.locator('a[href*="/reserve"]').first().click();
    await frame.locator("#reserve-form").waitFor();
    await page.locator("#shop-close").click();
    await waitForGuide();
    await page.goBack();
    assert.equal(page.url(), previous);

    // Opening a shared URL has no preceding guide entry.
    await page.goto(shop.href);
    await waitForShop();
    await page.locator("#shop-close").click();
    await waitForGuide();
    await page.goBack();
    assert.equal(page.url(), previous);
    await page.close();
    console.log(`Shop history passed at ${width}px`);
  }
} finally {
  await browser.close();
}
