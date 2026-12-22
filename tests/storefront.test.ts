import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { request as httpRequest } from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { createApp } from "../server/app.ts";
import { Store } from "../server/store.ts";
import { digest } from "../server/auth.ts";
import { sample, shopSchema } from "../server/domain.ts";
import { liveValue } from "../server/live-settings.ts";
import { buildStorefront, storefrontAssetObject, storefrontFile, storefrontObject, storefrontRenderer } from "../server/storefront-build.tsx";
import type { StorefrontFiles } from "../server/storefront-files.ts";
import type { Post } from "../server/post-domain.ts";
import { imageUses, managedImageIds } from "../server/image-references.ts";

import { standardTheme } from "../shared/theme-editing.ts";
import { restaurantDemoShops } from "../scripts/seed-restaurant-demo.ts";

process.env.DEMO_MODE = "true";

test("a retail storefront without reservations keeps its about page, products and inquiry link", () => {
  const published = shopSchema.parse({
    ...structuredClone(sample), industry: "other", reservationsEnabled: false, menus: [], staff: [],
    catalogProducts: [{ id: "notebook", name: "Grid Notebook", price: 500, active: true }],
  });
  const shop = { id: "retail", slug: "retail", owner: "owner@example.com", published, draft: null, revision: 1, history: [] };
  const shell = { html: '<html><head></head><body><div id="root"></div></body></html>', css: "" };
  const { pages } = buildStorefront(shop, [], "https://app.example.com", shell);
  for (const hosted of [false, true]) {
    const home = hosted ? "/" : "/s/retail";
    const html = pages[storefrontFile("", hosted, "en")];
    assert.ok(html.includes(`href="${home}?lang=en">About the shop</a>`));
    assert.ok(html.includes(`href="${home}?pane=contact&amp;lang=en">Inquiries</a>`));
    assert.match(html, /class="panel about"/);
    assert.match(html, /Grid Notebook/);
    assert.doesNotMatch(html, /pane=(?:reserve|mine)|<h3>Staff<\/h3>/);
  }
});

test("only Hybrid uses the sample café template and lists its visible products in JSON-LD", t => {
  const published = shopSchema.parse({
    ...structuredClone(sample), name: "Town Cafe", industry: "other", reservationsEnabled: false, menus: [], staff: [],
    catalogProducts: [{ id: "blend", name: "Town Blend", price: 500, active: true }],
  });
  const shop = { id: "sample", slug: "sample-0123456789abcdef01234567", owner: "owner@example.com", published, draft: null, revision: 1, history: [] };
  const shell = { html: '<html><head></head><body><div id="root"></div></body></html>', css: "" };
  const home = () => buildStorefront(shop, [], "https://app.example.com", shell).pages[storefrontFile("", false, "en")];
  const mode = process.env.GEMIHUB_HYBRID_DEMO;
  t.after(() => {
    if (mode === undefined) delete process.env.GEMIHUB_HYBRID_DEMO;
    else process.env.GEMIHUB_HYBRID_DEMO = mode;
  });
  delete process.env.GEMIHUB_HYBRID_DEMO;
  assert.doesNotMatch(home(), /class="sample-storefront"/);
  process.env.GEMIHUB_HYBRID_DEMO = "true";
  const html = home();
  assert.match(html, /class="sample-storefront"/);
  assert.match(html, /sample-cafe.webp/);
  assert.match(html.slice(html.indexOf("<body")), /Town Blend/);
  assert.match(html.slice(0, html.indexOf("<body")), /"name":"Town Blend"/);
});

test("a public restaurant home page embeds schema.org Restaurant JSON-LD with the hours, menu and list prices it shows", () => {
  const config = restaurantDemoShops("2030-01-11")[0].config;
  config.hours.holidays = ["2030-12-31"];
  config.hours.specialDays = [{ date: "2030-12-30", start: "11:00", end: "15:00" }];
  config.catalogProducts = [{ id: "sake", name: "Bottled sake", price: 3000, active: true }];
  const published = shopSchema.parse({ ...config, name: "Robata Test" });
  const shell = { html: '<html><head></head><body><div id="root"></div></body></html>', css: "" };
  const jsonLd = (html: string) => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  const shop = { id: "robata", slug: "robata", owner: "owner@example.com", published, draft: null, revision: 1, history: [] };
  const html = buildStorefront(shop, [], "https://app.example.com", shell).pages[storefrontFile("", false, "en")];
  const ld = jsonLd(html);
  assert.equal(ld["@type"], "Restaurant");
  assert.equal(ld.name, "Robata Test");
  assert.ok(ld.openingHoursSpecification.every((spec: { dayOfWeek?: unknown; validFrom?: string }) => spec.dayOfWeek && !spec.validFrom));
  assert.ok(ld.specialOpeningHoursSpecification.some((spec: { validFrom?: string; opens: string }) => spec.validFrom === "2030-12-31" && spec.opens === "00:00"));
  assert.ok(ld.specialOpeningHoursSpecification.some((spec: { validFrom?: string; opens: string }) => spec.validFrom === "2030-12-30" && spec.opens === "11:00"));
  const items = ld.hasMenu.hasMenuItem.map((item: { name: string }) => item.name);
  assert.ok(items.length > 0);
  assert.deepEqual(ld.makesOffer, [{ "@type": "Offer", price: 3000, priceCurrency: "JPY", itemOffered: { "@type": "Product", name: "Bottled sake" } }]);
  const first = config.menus.find(menu => menu.active)!;
  assert.deepEqual(ld.hasMenu.hasMenuItem[0], { "@type": "MenuItem", name: first.name, offers: { "@type": "Offer", price: first.price, priceCurrency: "JPY" } });
  for (const item of [...items, "Bottled sake"]) assert.ok(html.slice(html.indexOf("<body")).includes(item), `${item} is shown on the page`);
  assert.match(String(ld.acceptsReservations), /\/reserve$/);
  assert.doesNotMatch(JSON.stringify(ld), /total|availab/i, "list prices only, never totals or seats");
  published.screens = { about: { html: "<section>Welcome</section>", css: "" } };
  published.header.showDetails = false;
  const customHtml = buildStorefront(shop, [], "https://app.example.com", shell).pages[storefrontFile("", false, "en")];
  const custom = jsonLd(customHtml);
  assert.equal(custom.hasMenu, undefined);
  assert.equal(custom.openingHoursSpecification, undefined);
  assert.equal(custom.specialOpeningHoursSpecification, undefined);
  assert.deepEqual(custom.makesOffer, ld.makesOffer);
  assert.match(customHtml.slice(customHtml.indexOf("<body")), /Bottled sake/);

  published.header.showDetails = true;
  const home = () => buildStorefront(shop, [], "https://app.example.com", shell).pages[storefrontFile("", false, "en")];
  const headerHtml = home();
  assert.match(headerHtml, /class="salon-details"/);
  assert.deepEqual(jsonLd(headerHtml).openingHoursSpecification, ld.openingHoursSpecification);
  assert.equal(jsonLd(headerHtml).specialOpeningHoursSpecification, undefined);

  published.appearance!.theme = { ...standardTheme, headerHtml: '<header><slot name="navigation"></slot></header>' };
  const hiddenHtml = home();
  assert.doesNotMatch(hiddenHtml, /class="salon-details"/);
  assert.equal(jsonLd(hiddenHtml).openingHoursSpecification, undefined);
});

test("published salons and other shops classify active services separately from retail goods", () => {
  const shell = { html: '<html><head></head><body><div id="root"></div></body></html>', css: "" };
  for (const [industry, businessType, service, product] of [
    ["hair", "HairSalon", "Haircut", "Shampoo"],
    ["other", "LocalBusiness", "Repair appointment", "Repair kit"],
  ] as const) {
    const published = shopSchema.parse({ ...structuredClone(sample), industry, staff: [],
      menus: [30, 60].map(duration => ({ id: `service-${duration}`, name: service, duration, price: duration * 100, active: true })),
      catalogProducts: [500, 900].map(price => ({ id: `retail-${price}`, name: product, price, active: true })),
    });
    const shop = { id: industry, slug: industry, owner: "owner@example.com", published, draft: null, revision: 1, history: [] };
    const html = buildStorefront(shop, [], "https://app.example.com", shell).pages[storefrontFile("", false, "en")];
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    assert.equal(ld["@type"], businessType);
    assert.deepEqual(ld.makesOffer.map((offer: { itemOffered: unknown }) => offer.itemOffered), [
      { "@type": "Service", name: service }, { "@type": "Service", name: service },
      { "@type": "Product", name: product }, { "@type": "Product", name: product },
    ]);
    assert.deepEqual(ld.makesOffer.map((offer: { price: number }) => offer.price), [3000, 6000, 500, 900]);
  }
});

test("static builds freeze the design, managed images and translated navigation without app code or private data", () => {
  const config = shopSchema.parse(structuredClone(sample)), imageId = "a".repeat(64);
  config.name = "Moon <Atelier>";
  config.notificationEmail = "PRIVATE_INBOX@example.com";
  config.header.imageId = imageId;
  config.screens = { about: { html: '<section><h2>CUSTOM_ABOUT</h2><slot name="menus"></slot></section>', css: "h2 { padding: 23px; }" } };
  config.pages = [{ id: "story", slug: "story", title: "Story", navigationLabel: "Story", body: `<p>STORY_BODY</p><img data-image-id="${imageId}" alt="Story photo">`, css: "", imageUrl: "", layout: "standard" }];
  const screenImage = "b".repeat(64);
  config.screens.about!.html += `<img data-image-id="${screenImage}" alt="Shop photo">`;
  assert.ok(managedImageIds(config).includes(screenImage));
  assert.ok(imageUses(config, screenImage).length, "images frozen into screen designs remain protected from archival");
  assert.ok(imageUses(config, imageId).some(use => use.includes("Story")), "custom-page body images are public references too");
  const shop = { id: "shop", slug: "moon", owner: "PRIVATE_OWNER@example.com", published: config, draft: null, revision: 1, history: [], publication: "public" as const };
  const shell = { html: '<html><head><title>App</title></head><body><div id="root"></div></body></html>', css: ".app { color: red; }" };
  const images = { [imageId]: { mimeType: "image/png" as const, data: "aGVsbG8=" } };
  const build = buildStorefront(shop, [], "https://app.example.com", shell, images), files = build.pages;
  const ja = files[storefrontFile("", false, "ja")], en = files[storefrontFile("", true, "en")];
  // CSS and images are shared, content-addressed files referred to by URL, not embedded in every page.
  const imageName = `${createHash("sha256").update("hello").digest("hex")}.png`, cssName = `${createHash("sha256").update(shell.css).digest("hex")}.css`;
  assert.deepEqual(Object.keys(build.assets).sort(), [cssName, imageName].sort());
  assert.doesNotMatch(ja + en, /data:image|<style>\.app/);
  assert.ok(ja.includes(`<link rel="stylesheet" href="/s/moon/_assets/${cssName}">`) && en.includes(`<link rel="stylesheet" href="/_assets/${cssName}">`));
  assert.ok(ja.includes(`<meta property="og:image" content="https://app.example.com/s/moon/_assets/${imageName}">`), "a managed header image is the link preview image");
  // Each language is its own indexable URL.
  assert.ok(ja.includes('<link rel="canonical" href="https://app.example.com/s/moon">') && en.includes('<link rel="canonical" href="https://app.example.com/s/moon?lang=en">'));
  assert.ok(ja.includes('<link rel="alternate" hreflang="en" href="https://app.example.com/s/moon?lang=en">'));
  assert.match(ja, /CUSTOM_ABOUT/);
  assert.match(ja, /padding: 23px/);
  assert.ok(ja.includes(`/s/moon/_assets/${imageName}`));
  assert.doesNotMatch(ja, /PRIVATE_|type="module"|gemihub-storefront-state/);
  assert.match(ja, /href="\/s\/moon\?pane=reserve&amp;lang=ja"/);
  assert.match(en, /href="\/\?pane=reserve&amp;lang=en"/);
  assert.match(en, /Book now/);
  assert.ok(new RegExp(`STORY_BODY.*/_assets/${imageName}`, "s").test(files[storefrontFile("pages/story", true, "en")]));
  config.screens.about!.html = "<section>NO_MENU_SLOT</section>";
  const withoutSlots = buildStorefront(shop, [], "https://app.example.com", shell).pages[storefrontFile("", false, "ja")];
  assert.doesNotMatch(withoutSlots, new RegExp(config.menus[0].name));
});

test("publication uploads before cutover, reads never rebuild, and failed updates preserve the previous release", async t => {
  const store = new Store(":memory:"), objects = new Map<string, Buffer>();
  let writes = 0, failAfter = Infinity;
  let hold: Promise<void> | undefined, started: (() => void) | undefined;
  const files: StorefrontFiles = {
    async write(path, body) { writes++; started?.(); await hold; if (writes >= failAfter) throw new Error("fixture bucket unavailable"); objects.set(path, Buffer.from(body)); },
    async read(path) { return objects.get(path); },
    async remove(path) { objects.delete(path); },
  };
  const server = createApp(store, undefined, undefined, undefined, undefined, undefined, undefined, files);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.APP_ORIGIN = origin;
  t.after(async () => { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); await store.close(); });
  const shop = await store.createShop("owner@example.com");
  shop.published = shopSchema.parse(structuredClone(sample)); shop.publication = "public";
  shop.published.description = "PREVIOUS_DESCRIPTION";
  shop.published.notificationEmail = "private-inbox@example.com";
  shop.published.pages = [{ id: "story", slug: "story", title: "Story", navigationLabel: "Story", body: "<p>STORY_BODY</p>", imageUrl: "", layout: "standard" }];
  await store.saveShop(shop);
  await store.put("session", digest("owner"), { user: { email: shop.owner, role: "owner", name: "Owner", shopId: shop.id }, expires: Date.now() + 600000 });
  const top = `/s/${shop.slug}`, api = `/api/shops/${shop.id}`;
  const get = async (path: string, cookie = "", headers = {}) => fetch(origin + path, { headers: { Cookie: cookie, ...headers }, redirect: "manual" });
  const post = (path: string, body: unknown) => fetch(origin + path, { method: "POST", headers: { Origin: origin, Cookie: "gemihub_session=owner", "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const first = await get(top), original = await first.text();
  assert.equal(first.status, 200);
  assert.match(original, /PREVIOUS_DESCRIPTION/);
  assert.match(original, /data-page="static-storefront"/);
  assert.doesNotMatch(original, /private-inbox|type="module"|\/assets\/[^" ]+\.js/);
  const release = (await store.shop(shop.id))!.storefrontRelease!;
  assert.equal(release.renderer, storefrontRenderer);
  const css = original.match(/href="(\/s\/[^"]+\/_assets\/[a-f0-9]{64}\.css)"/)![1];
  const stylesheet = await get(css);
  assert.equal(stylesheet.status, 200);
  assert.equal(stylesheet.headers.get("cache-control"), "public, max-age=31536000, immutable");
  assert.match(stylesheet.headers.get("content-type")!, /^text\/css/);
  assert.equal((await get(`/s/${shop.slug}/_assets/${"d".repeat(64)}.css`)).status, 404, "only assets of the shop's releases are served");
  const before = writes;
  assert.equal((await get(top)).status, 200);
  assert.equal(writes, before, "ordinary reads never rebuild or upload");
  assert.equal((await get(top, "", { "If-None-Match": first.headers.get("etag")! })).status, 304);
  assert.equal((await get(top + "?pane=reserve")).headers.get("cache-control"), "private, no-store");
  assert.match(await (await get(top + "?pane=reserve")).text(), /<div id="root"><\/div>/);
  assert.equal((await get(top + "/pages/missing")).status, 404);
  assert.match(await (await get(top + "/pages/story?lang=en")).text(), /STORY_BODY/);
  assert.match(await (await get(top + "/sitemap.xml")).text(), /pages\/story/);

  await store.put("session", digest("customer"), { user: { email: "customer@example.com", role: "customer", name: "Customer", shopId: shop.id }, expires: Date.now() + 600000 });
  await store.put("session", digest("foreign"), { user: { email: "foreign@example.com", role: "customer", name: "Foreign customer", shopId: "another-shop" }, expires: Date.now() + 600000 });
  for (const path of [top, top + "/pages/story", top + "/announcements"]) for (const lang of ["ja", "en"]) {
    const url = `${path}?lang=${lang}`;
    const anonymous = await get(url), anonymousHtml = await anonymous.text();
    assert.match(anonymousHtml, /<section class="public-auth">/);
    assert.match(anonymous.headers.get("vary")!, /Cookie/);
    for (const account of ["owner", "customer"]) {
      const cookie = `gemihub_session=${account}`;
      const signedIn = await get(url, cookie, { "If-None-Match": anonymous.headers.get("etag")! });
      assert.equal(signedIn.status, 200, "signing in cannot reuse the anonymous page");
      const signedInHtml = await signedIn.text();
      assert.equal(signedInHtml, anonymousHtml.replace(/<section class="public-auth">[\s\S]*?<\/section>/, ""), "only the fixed sign-in prompt changes");
      assert.doesNotMatch(signedInHtml, /<section class="public-auth">/);
      assert.match(signedIn.headers.get("vary")!, /Cookie/);
      const etag = signedIn.headers.get("etag")!;
      assert.equal((await get(url, cookie, { "If-None-Match": etag })).status, 304);
      assert.equal((await get(url, "", { "If-None-Match": etag })).status, 200, "logging out restores the anonymous prompt");
    }
    assert.match(await (await get(url, "gemihub_session=foreign")).text(), /<section class="public-auth">/, "a customer of another shop can still sign in");
  }
  assert.equal(writes, before, "session-specific sign-in visibility never rebuilds the release");

  const value = { ...liveValue(shop.published, "basic") as object, description: "NEXT_DESCRIPTION" };
  let releaseHold!: () => void;
  hold = new Promise<void>(resolve => { releaseHold = resolve; });
  const uploading = new Promise<void>(resolve => { started = resolve; });
  failAfter = writes + 3;
  const failed = post(api + "/live-settings/basic", { value, requestId: randomUUID() });
  await uploading;
  const during = await Promise.race([get(top), new Promise<never>((_, reject) => setTimeout(() => reject(new Error("static page waits for the publication lock")), 1500))]);
  assert.match(await during.text(), /PREVIOUS_DESCRIPTION/, "the old release stays readable during uploads");
  releaseHold(); hold = undefined; started = undefined;
  assert.equal((await failed).status, 503);
  assert.deepEqual((await store.shop(shop.id))!.storefrontRelease, release);
  assert.match(await (await get(top)).text(), /PREVIOUS_DESCRIPTION/);
  failAfter = Infinity;
  const retried = await post(api + "/live-settings/basic", { value, requestId: randomUUID() });
  assert.equal(retried.status, 200, await retried.clone().text());
  assert.match(await (await get(top)).text(), /NEXT_DESCRIPTION/);
  assert.notEqual((await store.shop(shop.id))!.storefrontRelease!.id, release.id);
  assert.ok(objects.has(storefrontObject(shop.id, release, storefrontFile("", false, "ja"))), "old objects survive cutover");
  // The current release and the two before it are kept; older pages are deleted, shared assets stay while used.
  for (const description of ["THIRD_DESCRIPTION", "FOURTH_DESCRIPTION"]) assert.equal((await post(api + "/live-settings/basic", { value: { ...value, description }, requestId: randomUUID() })).status, 200);
  assert.equal(objects.has(storefrontObject(shop.id, release, storefrontFile("", false, "ja"))), false, "releases beyond retention are removed");
  assert.ok(objects.has(storefrontAssetObject(shop.id, css.split("/").pop()!)), "a stylesheet kept releases use is not removed");
  assert.equal((await get(css)).status, 200);

  // A concurrent configuration change during conversion must survive the older build.
  const legacyShop = (await store.shop(shop.id))!;
  delete legacyShop.storefrontRelease;
  await store.saveShop(legacyShop);
  hold = new Promise<void>(resolve => { releaseHold = resolve; });
  const writing = new Promise<void>(resolve => { started = resolve; });
  const pending = get(top);
  await Promise.race([writing, pending.then(async response => assert.fail(`conversion ended before upload: ${response.status} ${await response.text()}`))]);
  const intervening = (await store.shop(shop.id))!;
  intervening.published!.description = "CONCURRENT_DESCRIPTION";
  await store.saveShop(intervening);
  releaseHold(); hold = undefined; started = undefined;
  assert.equal((await pending).status, 409);
  assert.equal((await store.shop(shop.id))!.published!.description, "CONCURRENT_DESCRIPTION");
  assert.match(await (await get(top)).text(), /CONCURRENT_DESCRIPTION/);

  // Publishing and withdrawing articles update the generated home, archive and article together.
  const content = { category: "blogs", title: "Winter story", date: "2030-01-02", slug: "winter", excerpt: "Winter excerpt", body: "WINTER_BODY" };
  const articleResponse = await post(api + "/posts", { content, publish: true, requestId: randomUUID() });
  assert.equal(articleResponse.status, 200);
  const article = await articleResponse.json() as Post;
  assert.match(await (await get(top + "/blogs/2030-01-02-winter")).text(), /WINTER_BODY/);
  assert.match(await (await get(top)).text(), /Winter story/);
  assert.equal((await post(api + `/posts/${article.id}/unpublish`, { version: article.version })).status, 200);
  assert.equal((await get(top + "/blogs/2030-01-02-winter")).status, 404);
  assert.doesNotMatch(await (await get(top + "/blogs")).text(), /Winter story/);

  // Host aliases read the same release with the correct relative links and canonical URL.
  const current = (await store.shop(shop.id))!;
  current.domain = "static.example.test"; current.domainVerified = true; delete current.storefrontRelease;
  await store.saveShop(current);
  const hosted = await new Promise<string>((resolve, reject) => {
    httpRequest(origin + "/pages/story", { headers: { Host: current.domain } }, response => {
      let body = ""; response.on("data", chunk => { body += chunk; }); response.on("end", () => resolve(body));
    }).on("error", reject).end();
  });
  assert.match(hosted, /href="https:\/\/static.example.test\/pages\/story"/);
  assert.match(hosted, /href="\/\?pane=reserve&amp;lang=ja"/);
  current.publication = "provisional"; delete current.storefrontRelease; await store.saveShop(current);
  assert.equal((await get(top)).status, 302);
  assert.equal((await get(top, "gemihub_session=owner")).headers.get("cache-control"), "private, no-store");
  assert.match(await (await get(top, "gemihub_session=owner")).text(), /noindex, nofollow/);
  assert.equal((await get(top + "/sitemap.xml")).status, 404);

  // A release from an older generator is still served while the background loop rebuilds it.
  current.publication = "public"; await store.saveShop(current);
  assert.equal((await get(top)).status, 200);
  const stale = (await store.shop(shop.id))!; stale.storefrontRelease = { ...stale.storefrontRelease!, renderer: storefrontRenderer - 1 }; await store.saveShop(stale);
  const staleWrites = writes;
  assert.equal((await get(top)).status, 200);
  assert.equal(writes, staleWrites, "reads never rebuild an existing release");
  // An image that cannot be read is left out of the page instead of blocking publication.
  stale.published!.header.imageId = "c".repeat(64); delete stale.storefrontRelease; await store.saveShop(stale);
  const withoutImage = await get(top);
  assert.equal(withoutImage.status, 200);
  assert.doesNotMatch(await withoutImage.text(), /og:image/);
  // A failed first conversion backs off instead of rebuilding on every request.
  delete stale.storefrontRelease; await store.saveShop(stale);
  failAfter = writes + 1;
  assert.equal((await get(top)).status, 503);
  const failedWrites = writes, retry = await get(top);
  assert.equal(retry.status, 503);
  assert.equal(retry.headers.get("retry-after"), "60");
  assert.equal(writes, failedWrites, "requests during the backoff do not rebuild");
});
