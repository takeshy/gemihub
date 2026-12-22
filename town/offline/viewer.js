import maplibregl from "maplibre-gl";
import { FileSource, PMTiles } from "pmtiles";
import "./viewer.css";
import { activePack, deletePack } from "../site/town-storage.js";
import { townPaths } from "../site/town-area.js";
import { bindDownload } from "../site/town-download.js";
import { bindSavedNano } from "./nano-ui.js";
import { hoursAt, scheduleText, tokyoDateTime } from "./hours.js";

const el = id => document.getElementById(id);
const normalize = value => value.normalize("NFKC").toLowerCase().trim();
const node = (tag, text) => {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
};

async function openOnline(url, button, sameTab = false) {
  const status = sameTab ? el("back-status") : button.parentElement.querySelector("[role=status]");
  if (!navigator.onLine) { status.textContent = "Couldn’t connect. You’re still viewing the saved guide."; return; }
  // Keep the saved guide available even if connectivity changes during navigation.
  const tab = sameTab ? window : window.open("about:blank", "_blank");
  if (!tab) { status.textContent = "Allow pop-ups to open the online page."; return; }
  if (!sameTab) tab.opener = null;
  try {
    const target = new URL(url);
    if (!["http:", "https:"].includes(target.protocol)) throw new Error();
    const response = await fetch(target, { method: "HEAD", mode: "no-cors", cache: "no-store",
      credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(8000) });
    if (response.type !== "opaque" && !response.ok) throw new Error();
    if (sameTab) location.assign(target.href);
    else tab.location.replace(target.href);
    status.textContent = "";
  } catch {
    if (!sameTab) tab.close();
    status.textContent = "Couldn’t connect. You’re still viewing the saved guide.";
  }
}

function shopCard(shop, when) {
  const article = document.createElement("article");
  article.className = "shop-card";
  const category = node("span", shop.category);
  category.className = "eyebrow";
  const card = document.createElement("details");
  card.id = "shop-" + shop.id;
  article.append(category, node("h3", shop.name), node("p", shop.description), card);
  card.append(node("summary", "Address and opening hours"), node("p", shop.address || "Address not listed"),
    node("p", "According to saved hours (Japan time): " + hoursAt(shop, when, true)));
  if (shop.coordinates) card.append(node("p", (shop.demoPin ? "Fictional shop · demo pin: " : "Location: ") + shop.coordinates.slice().reverse().join(", ")));
  else card.append(node("p", "Location not listed."));
  const hours = node("p", "Published hours\n" + scheduleText(shop, undefined, true));
  hours.className = "hours";
  card.append(hours);
  for (const [label, url] of [["View live shop page", shop.pageUrl], ["Book online", shop.reservationUrl]]) {
    if (!url) continue;
    const button = node("button", label);
    button.className = "shop-map-button";
    button.onclick = () => openOnline(url, button);
    card.append(button);
  }
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  card.append(status);
  return article;
}

async function showMap(blob, bounds, selectShop) {
  const archive = new PMTiles(new FileSource(new File([blob], "map.pmtiles")));
  const header = await archive.getHeader();
  maplibregl.addProtocol("town", async ({ url }, controller) => {
    const tile = /^town:\/\/map\/(\d+)\/(\d+)\/(\d+)$/.exec(url);
    if (!tile) throw new Error("Unknown local tile");
    const result = await archive.getZxy(...tile.slice(1).map(Number), controller.signal);
    if (!result) throw new Error("Tile outside archive");
    return { data: result.data };
  });
  const map = new maplibregl.Map({ container: "map", attributionControl: false,
    center: [(bounds[0]+bounds[2])/2, (bounds[1]+bounds[3])/2], zoom: Math.min(header.maxZoom, Math.max(header.minZoom, 15.5)),
    minZoom: Math.max(0, header.minZoom - 1), maxZoom: Math.min(24, Math.max(header.maxZoom, header.minZoom + 1)),
    renderWorldCopies: false, dragRotate: false, pitchWithRotate: false, maxPitch: 0,
    style: { version: 8, sources: {
      base: { type: "raster", tiles: ["town://map/{z}/{x}/{y}"], tileSize: 256, bounds, minzoom: header.minZoom, maxzoom: header.maxZoom },
      shops: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    }, layers: [
      { id: "outside", type: "background", paint: { "background-color": "#dbded7" } },
      { id: "streets", type: "raster", source: "base", paint: { "raster-fade-duration": 0 } },
      { id: "shops", type: "circle", source: "shops", paint: { "circle-color": "#a03d23", "circle-radius": 9,
        "circle-stroke-width": 3, "circle-stroke-color": "#fffaf0" } },
    ] } });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }));
  const extent = () => {
    const visible = map.getBounds();
    el("extent").textContent = visible.getWest() < bounds[0] || visible.getEast() > bounds[2] ||
      visible.getSouth() < bounds[1] || visible.getNorth() > bounds[3] ? "The grey area is outside your saved map." : "";
  };
  map.on("moveend", extent);
  extent();
  map.on("click", "shops", event => selectShop(event.features[0].properties.id));
  return map;
}

async function start() {
  const active = await activePack();
  if (!active) { location.reload(); return; }
  const { savedPath, mapFile } = townPaths(active.pack.areaId);
  const townName = active.pack.areaName || active.pack.areaId;
  const fromCache = name => active.cache.match(savedPath + name);
  const shops = await (await fromCache("shops.json")).json();
  const stamp = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tokyo", year: "numeric", month: "long",
    day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(active.pack.asOf));
  el("as-of").textContent = "Shop information as of " + stamp + " (Japan time)";
  if (el("shop-count")) el("shop-count").textContent = shops.length;
  bindSavedNano(shops);
  let map;
  function filter() {
    const query = normalize(el("query").value), when = tokyoDateTime();
    const visible = shops.filter(shop => normalize(shop.name + " " + shop.category).includes(query));
    el("count").textContent = visible.length + (visible.length === 1 ? " shop" : " shops");
    el("shop-list").replaceChildren(...visible.map(shop => shopCard(shop, when)));
    map?.getSource("shops")?.setData({ type: "FeatureCollection",
      features: visible.filter(shop => shop.coordinates).map(shop => ({ type: "Feature",
        geometry: { type: "Point", coordinates: shop.coordinates }, properties: { id: shop.id } })) });
  }
  filter();
  el("query").addEventListener("input", filter);
  el("saved-search").addEventListener("submit", event => {
    event.preventDefault();
    el("query").value = event.currentTarget.elements.shop.value;
    filter();
    location.hash = "registered-shops";
    el("query").focus({ preventScroll: true });
  });
  bindDownload(el("update"), () => location.replace(savedPath), { id: active.pack.areaId, name: townName });
  el("online").onclick = event => {
    event.preventDefault();
    openOnline(el("online").href, el("online"), true);
  };
  el("remove").onclick = async () => {
    if (window.confirm(`Remove the saved ${townName} map and shop details from this device?`)) {
      try {
        await deletePack();
        map?.remove();
        location.replace(savedPath);
      }
      catch { el("notice").textContent = "Couldn’t remove the saved guide. Try again."; }
    }
  };
  try {
    map = await showMap(await (await fromCache(mapFile)).blob(), active.pack.bounds, id => {
      const card = el("shop-" + id);
      if (card) { card.open = true; card.scrollIntoView({ block: "start" }); }
    });
    map.on("load", filter);
  } catch { el("map").textContent = "The map couldn’t be displayed. You can still browse the shop list."; }
}
start().catch(() => { el("notice").textContent = "Couldn’t load the saved guide."; });
