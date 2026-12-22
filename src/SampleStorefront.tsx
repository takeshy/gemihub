import React from "react";
import { publishedProducts, hoursText, type ShopConfig } from "../server/domain";
import { tr, intlLocale } from "../shared/i18n";
import { formatMoney } from "../shared/region";

export type SampleOffering = { key: string; name: string; type: "MenuItem" | "Product"; price?: number; currency?: string };

/** What the sample home page lists, in order; the storefront's JSON-LD repeats exactly this. */
export function sampleOfferings(config: ShopConfig): SampleOffering[] {
  const products = publishedProducts(config);
  const items: SampleOffering[] = (config.products || []).filter(name => !products.some(product => product.name === name)).map(name => ({ key: `legacy-${name}`, name, type: "Product" }));
  return [...items, ...products.map(item => ({ key: `product:${item.id}`, name: item.name, type: "Product" as const, price: item.price, currency: item.currency }))];
}

export function SampleStorefront({ config }: { config: ShopConfig }) {
  const cafe = /\bcafe\b|café|喫茶|カフェ/i.test(`${config.name} ${config.description}`);
  const offerings = sampleOfferings(config).map(item => ({ ...item,
    price: item.price === undefined ? undefined : formatMoney(item.price, item.currency as Parameters<typeof formatMoney>[1], intlLocale()) }));
  const menu = cafe ? (tr("メニュー")) : (tr("商品・サービス"));
  const hours = tr("営業時間");
  const category = cafe ? (tr("街のカフェ")) : (tr("街のお店"));
  const photo = cafe ? { src: "/media/sample-cafe.webp", alt: tr("木のテーブルに置かれたコーヒーとトースト") } : undefined;
  const action = offerings.length ? (cafe ? (tr("メニューを見る")) : menu) : hours;
  return <div className="sample-storefront">
    <header className="sample-store-masthead">
      <a href="#shop-introduction">{config.name}</a>
      <nav aria-label={tr("店内ナビゲーション")}>
        {!!offerings.length && <a href="#shop-products">{menu}</a>}
        <a href="#shop-hours">{hours}</a>
      </nav>
    </header>
    <section id="shop-introduction" className={`sample-store-hero${photo ? " sample-store-with-photo" : ""}`} aria-labelledby="sample-store-title">
      <div className="sample-store-intro">
        <p className="sample-store-eyebrow">{category}</p>
        <h1 id="sample-store-title">{config.name}</h1>
        <p className="sample-store-description">{config.description}</p>
        <a className="sample-store-action" href={offerings.length ? "#shop-products" : "#shop-hours"}>
          {action}
        </a>
      </div>
      {photo && <figure className="sample-store-photo">
        <img src={photo.src} alt={photo.alt} />
        <figcaption>{tr("イメージ写真")}</figcaption>
      </figure>}
    </section>
    <div className={`sample-store-details${offerings.length ? " sample-store-with-menu" : ""}`}>
      {!!offerings.length && <section id="shop-products" aria-labelledby="sample-store-menu">
        <h2 id="sample-store-menu">{menu}</h2>
        <ul>{offerings.map(item => <li key={item.key}>{item.name}{item.price && <small>{item.price}</small>}</li>)}</ul>
      </section>}
      <section id="shop-hours" aria-labelledby="sample-store-hours">
        <h2 id="sample-store-hours">{hours}</h2>
        <p>{hoursText(config)}</p>
      </section>
    </div>
    <footer className="sample-store-footer">
      <span>© {config.name}</span>
      <span>{tr("架空のサンプル店舗")}</span>
    </footer>
  </div>;
}
