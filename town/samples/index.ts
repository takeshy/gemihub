import type { IncomingMessage, ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { createApp } from "../../server/app.ts";
import { appSite, storefrontAssistant, storefrontFacts } from "../../server/agentic.ts";
import { sample, shopSchema } from "../../server/domain.ts";
import { withOrigin } from "../../server/auth.ts";
import { Store, type Shop } from "../../server/store.ts";
import { seedRestaurantDemo } from "../../scripts/seed-restaurant-demo.ts";
import { decorateRestaurant } from "./theme.ts";
import { englishRestaurant, seedSampleArticles } from "./content.ts";
import { localeForRequest, requestLocale } from "../../server/i18n.ts";
import type { StorefrontTranslation } from "../../server/storefront-build.tsx";
import { standardTheme, defaultAppearance } from "../../shared/theme-editing.ts";
import { renderSampleRetail } from "./retail.ts";

/** Only the four fictional storefronts use this isolated, non-persistent store. */
export async function createSamples(shopOrigin: string) {
  const demoArea = "神奈川県横浜市港北区大倉山";
  const store = new Store(":memory:");
  const english = new Map<string, StorefrontTranslation>();
  const { shops: restaurants } = await seedRestaurantDemo(store);
  const restaurantSlugs = new Set(restaurants);
  for (const shop of await store.list<Shop>("shop")) {
    if (!shop.published?.seating) throw new Error(`Missing seating configuration for ${shop.slug}`);
    shop.published.address = `${demoArea}（架空のデモ店舗）`;
    decorateRestaurant(shop.published, shop.slug);
    shop.published.description += " 予約体験用の架空店舗です。氏名と電話番号はテスト用の値を入力してください。";
    shop.published.seating.confirmationCall = false;
    shop.published = shopSchema.parse(shop.published);
    shop.published.header.imageUrl = `${shopOrigin}/s/${shop.slug}/demo-photo.webp`;
    await store.saveShop(shop);
    english.set(shop.id, { config: englishRestaurant(shop.published, shop.slug), posts: await seedSampleArticles(store, shop.id, shop.slug) });
  }

  const retail = {
    name: "文具と器 こまど",
    area: demoArea,
    hours: "土曜 12:00〜21:00",
    products: ["作家の器", "手帳", "紙雑貨", "贈り物用の文具"],
  };
  const retailBase = "/s/komado";
  const agentBase = `${retailBase}/agent`;
  const photos = new Map(await Promise.all([
    ...[...restaurants, "komado"].map(slug => [`/s/${slug}/demo-photo.webp`, `${slug}.webp`]),
    [`${retailBase}/okurayama.webp`, "okurayama.webp"],
  ].map(async ([path, file]) => [path, await readFile(new URL(`./assets/${file}`, import.meta.url))] as const)));
  const retailConfig = shopSchema.parse({ ...structuredClone(sample), name: retail.name, industry: "other",
    description: `作家の器、手帳、紙雑貨、贈り物用の文具を扱う架空のデモ店舗。`, address: demoArea,
    appearance: { ...defaultAppearance, theme: { ...standardTheme,
      headerHtml: '<header class="komado-article-header"><slot name="title"></slot><slot name="navigation"></slot></header>',
      headerCss: '.komado-article-header { border-top: 3px double #554961; padding: 1rem; } .komado-article-header .public-nav a[href*="pane=contact"] { display: none; }',
      css: ':root { --cream: #f4eddf; --ink: #292635; --green: #563f65; }',
    } },
    products: retail.products, menus: [], staff: [], ownerBooking: true, reservationsEnabled: false,
    hours: { start: "12:00", end: "21:00", closedWeekdays: [0, 1, 2, 3, 4, 5], holidays: [] },
  });
  await store.saveShop({ id: "sample-komado", slug: "komado", owner: "komado-owner@example.com",
    published: retailConfig, publication: "public", draft: null, revision: 1, history: [] });
  const retailEn = { name: "Komado Ceramics & Stationery", area: "Okurayama, Kohoku Ward, Yokohama", hours: "Saturdays, noon to 9 pm",
    products: ["Handmade ceramics", "Planners", "Paper goods", "Stationery gifts"] };
  const configEn = { ...retailConfig, name: retailEn.name, description: "Handmade ceramics and stationery for daily use and gifts.", address: retailEn.area, products: retailEn.products };
  english.set("sample-komado", { config: configEn, posts: await seedSampleArticles(store, "sample-komado", "komado") });
  const retailPages = Object.fromEntries((["ja", "en"] as const).map(locale => requestLocale.run(locale, () => {
    const en = locale === "en";
    const guide = storefrontAssistant({ slug: "komado", config: en ? configEn : retailConfig }, appSite(shopOrigin, "komado"));
    return [locale, { csp: guide.csp, html: renderSampleRetail(retailBase, en ? retailEn : retail, guide, en) }];
  })));

  const categories = new Map([["akari", "和食・炉端焼き"], ["trattoria-sole", "イタリアン・イタリア料理"],
    ["kanton-ryu", "中華・広東料理"], ["komado", "雑貨・生活雑貨"]]);
  const rows = (await store.list<Shop>("shop")).map(shop => {
    const config = shop.published!;
    const restaurant = restaurantSlugs.has(shop.slug);
    const pageUrl = shopOrigin + "/s/" + shop.slug + "/";
    const cuisine = categories.get(shop.slug)!;
    return {
      id: shop.slug, name: config.name, area: demoArea, cuisine, address: config.address, industry: config.industry,
      description: config.description, pageUrl, networkUrl: pageUrl + "agent/" + (restaurant ? "reservation_concierge" : "shop_guide"),
      reservationEnabled: restaurant, ...(restaurant ? { reservationUrl: pageUrl + "reserve" } : {}),
      facts: storefrontFacts({ slug: shop.slug, config }, appSite(shopOrigin, shop.slug)),
    };
  });
  const app = createApp({ store, fictionalDemo: true, englishStorefronts: english });
  function serve(req: IncomingMessage, res: ServerResponse) {
    const servePage = () => withOrigin(shopOrigin, () => { app.emit("request", req, res); });
    const path = new URL(req.url || "/", shopOrigin).pathname;
    const read = req.method === "GET" || req.method === "HEAD";
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (read && ["/storefront-login.js", "/assets/gemihub-mark.svg", "/assets/gemihub-mark.png", "/favicon.ico", "/api/ai/config"].includes(path)) {
      servePage();
      return;
    }
    // Discard storefront analytics from demonstrations.
    const event = /^\/api\/public\/([a-z-]+)\/(?:page-views|booking-events|activity)$/.exec(path);
    if (req.method === "POST" && event && categories.has(event[1])) {
      req.resume();
      res.writeHead(204); res.end();
      return;
    }
    const photo = read ? photos.get(path) : undefined;
    if (photo) {
      res.writeHead(200, { "Content-Type": "image/webp", "Content-Length": photo.byteLength, "Cache-Control": "public, max-age=3600" });
      res.end(req.method === "HEAD" ? undefined : photo);
      return;
    }
    if (read && (path === retailBase || path === `${retailBase}/`)) {
      const page = retailPages[localeForRequest(req)];
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": page.csp, Vary: "Accept-Language, Cookie, X-Gemihub-Language" });
      res.end(req.method === "HEAD" ? undefined : page.html);
      return;
    }
    if (read && /^\/s\/komado\/(?:blogs|announcements|_assets)(?:\/|$)/.test(path)) {
      servePage();
      return;
    }
    if (path.startsWith(`${agentBase}/`) && (read || path === `${agentBase}/mcp` && (req.method === "POST" || req.method === "OPTIONS"))) {
      servePage();
      return;
    }
    const page = /^\/s\/([a-z-]+)(?:\/|$)/.exec(path);
    const api = /^\/api\/public\/([a-z-]+)(?:\/(seats|bookings))?$/.exec(path);
    const mcp = page && path.endsWith("/agent/mcp") && (req.method === "POST" || req.method === "OPTIONS");
    const booking = api?.[2] === "bookings" && req.method === "POST";
    if (page && restaurantSlugs.has(page[1]) && (read || mcp) || api && restaurantSlugs.has(api[1]) && (read && api[2] !== "bookings" || booking)) {
      if (booking && req.headers.origin !== shopOrigin) { res.writeHead(403); res.end(); return; }
      servePage();
      return;
    }
    res.writeHead(404); res.end();
  }
  return { rows, serve, async close() { app.emit("close"); await store.close(); } };
}
