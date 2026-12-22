// Published shop data for the three fictional restaurants. Their photos and theme
// slots use the same image library and storefront renderer as an owner-built shop.
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { shopSchema } from "../../server/domain.ts";
import { uploadMenuImage } from "../../server/menu-images.ts";
import { shopStorage } from "../../server/shop-storage.ts";
import type { Shop, Store } from "../../server/store.ts";
import { seedStorefrontPosts } from "./hybrid-storefront-posts.ts";
import { standardTheme } from "../../shared/theme-editing.ts";

type DiningTheme = { photo: string; cuisine: [string, string]; ink: string; paper: string; line: string; accent: string; headerCss: string };
const storefronts: Record<string, DiningTheme> = {
  akari: {
    photo: "../site/media/robata-akari.webp",
    cuisine: ["Japanese charcoal grill", "炭火の炉端焼き"],
    ink: "#34281f", paper: "#faf7f0", line: "#d9cbb7", accent: "#69432d",
    headerCss: `
      .hero { display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); background: #2c2119; color: #ffefd9; border-radius: 8px; overflow: hidden; }
      .intro { align-self: center; padding: clamp(30px, 5vw, 68px); }
      .photo { min-height: clamp(300px, 33vw, 470px); }
      @container storefront (max-width: 660px) {
        .hero { grid-template-columns: 1fr; }
        .photo { min-height: 0; aspect-ratio: 4 / 3; }
      }`,
  },
  "trattoria-sole": {
    photo: "../site/media/trattoria-sole.webp",
    cuisine: ["Italian kitchen", "イタリア料理"],
    ink: "#293e2a", paper: "#fbf7ea", line: "#b7bba3", accent: "#36563c",
    headerCss: `
      .hero { border-top: 3px double var(--line); }
      .intro { padding: clamp(22px, 3.5vw, 48px) 16px; text-align: center; }
      .intro p { margin-inline: auto; }
      .photo { height: clamp(200px, 29vw, 366px); }
      .photo img { object-position: 50% 65%; }`,
  },
  "kanton-ryu": {
    photo: "../site/media/kanton-ryu.webp",
    cuisine: ["Cantonese cuisine", "広東料理"],
    ink: "#49232a", paper: "#f7efe4", line: "#bea88b", accent: "#702736",
    headerCss: `
      .hero { display: grid; align-items: center; min-height: clamp(320px, 35vw, 440px); }
      .hero > * { grid-area: 1 / 1; }
      .photo { align-self: stretch; }
      .intro { z-index: 1; margin: clamp(20px, 4vw, 48px); width: min(43%, 420px); padding: clamp(24px, 3vw, 42px); text-align: center; color: #fff4da; background: #581e29; outline: 3px double #cfad74; outline-offset: -8px; }
      .intro h1 { font-size: clamp(2.7rem, 5.5vw, 5rem); }
      @container storefront (max-width: 660px) {
        .hero { display: flex; flex-direction: column-reverse; min-height: 0; }
        .photo { height: 210px; }
        .photo figcaption { top: .7rem; bottom: auto; }
        .intro { width: calc(100% - 24px); margin: -20px 0 12px; }
      }`,
  },
};

const label = (en: string, ja: string) => `<span lang="en">${en}</span><span lang="ja">${ja}</span>`;
const languages = '.dining:lang(en) [lang="ja"], .dining:lang(ja) [lang="en"] { display: none; }';
const headerCss = `
  .dining { max-width: 1220px; margin: auto; padding: 0 clamp(16px, 4vw, 56px); }
  .intro h1 { margin: .12em 0 .25em; color: inherit; font: 500 clamp(2.8rem, 5.4vw, 5.6rem)/1.04 Georgia, "Yu Mincho", serif; letter-spacing: -.045em; }
  .intro p { margin-block: 0; max-width: 40ch; font-size: 1.1rem; line-height: 1.65; }
  .intro .cuisine { font-size: .83rem; font-weight: 650; letter-spacing: .13em; text-transform: uppercase; }
  .photo { position: relative; margin: 0; overflow: hidden; }
  .photo img { position: absolute; inset: 0; width: 100%; height: 100%; max-height: none; border-radius: 0; object-fit: cover; }
  .photo figcaption { position: absolute; right: .7rem; bottom: .7rem; padding: .12rem .5rem; font-size: .72rem; color: #fff; background: #261d18dd; }
  .public-nav { justify-content: center; align-items: center; gap: .25rem 1rem; margin: 0; padding: .55rem 0; border-block: 1px solid var(--line); }
  .public-nav a { color: inherit; font-size: .95rem; padding: .6em .9em; }
  .public-nav .active { color: white; background: var(--green); border-radius: .25rem; border-bottom-color: var(--green); }
`;
const about = {
  html: `<div class="dining menu-and-hours">
    <section><h2>${label("Menu", "メニュー")}</h2><slot name="menus"></slot></section>
    <section><h2>${label("Opening hours", "営業時間")}</h2><slot name="hours"></slot>
      <h3>${label("Directions", "アクセス")}</h3><slot name="access"></slot>
      <h3>${label("Staff", "スタッフ")}</h3><slot name="staff"></slot></section>
  </div>`,
  css: `${languages}
    .menu-and-hours { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: clamp(20px, 6vw, 84px); }
    .menu-and-hours h2 { margin: 0 0 .6em; font: 500 clamp(1.8rem, 3vw, 2.6rem)/1.15 Georgia, "Yu Mincho", serif; color: inherit; }
    .menu-and-hours h3 { margin: 1.3em 0 .3em; }
    .menu-row { align-items: baseline; font-size: 1rem; }
    @container storefront (max-width: 660px) { .menu-and-hours { grid-template-columns: 1fr; } }`,
};

export const demoAddress = "神奈川県横浜市港北区大倉山（架空の店舗）";

export async function seedDemoStorefronts(store: Store) {
  const { customerFiles } = shopStorage(store);
  for (const shop of await store.list<Shop>("shop")) {
    const design = storefronts[shop.slug];
    if (!design || !shop.published) continue;
    const bytes = await readFile(new URL(design.photo, import.meta.url));
    const { imageId } = await uploadMenuImage(store, shop, {
      requestId: randomUUID(), name: design.photo.split("/").at(-1), mimeType: "image/webp", data: bytes.toString("base64"),
    }, customerFiles, "");
    const config = shop.published;
    const theme = {
      ...standardTheme,
      css: `:root { color: ${design.ink}; background: ${design.paper}; --line: ${design.line}; --green: ${design.accent}; }`,
      headerHtml: `<header class="dining"><div class="hero">
        <div class="intro"><p class="cuisine">${label(...design.cuisine)}</p><slot name="title"></slot><slot name="subtitle"></slot></div>
        <figure class="photo"><slot name="image"></slot><figcaption>${label("Illustrative photo", "イメージ写真")}</figcaption></figure>
        </div><slot name="navigation"></slot></header>`,
      headerCss: `${languages}\n${headerCss}\n${design.headerCss}`,
      bodyHtml: '<div class="content"><slot name="content"></slot></div>',
      bodyCss: '.content { max-width: 1220px; margin: auto; padding: clamp(24px, 4vw, 48px) clamp(16px, 4vw, 56px); }',
    };
    shop.published = shopSchema.parse({ ...config, header: { ...config.header, imageId },
      appearance: { ...config.appearance, theme }, screens: { ...config.screens, about } });
    await store.saveShop(shop);
    await seedStorefrontPosts(store, shop);
  }
}
