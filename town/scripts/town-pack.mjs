import { createHash } from "node:crypto";
import { demoCoordinates } from "./hybrid-neighborhood.mjs";
import { openingHoursSpecification } from "../hybrid/schema-org.js";

import { defaultTown, townPaths } from "../site/town-area.js";

export const bounds = defaultTown.bounds;
export const digest = bytes => createHash("sha256").update(bytes).digest("hex");
export const fileEntry = (name, bytes) => ({ name, size: bytes.length, sha256: digest(bytes) });

export function publicSnapshot(shops, area = defaultTown) {
  const bounds = area.bounds;
  const selected = area.shopIds && new Set(area.shopIds);
  const inside = ([lon, lat]) => lon >= bounds[0] && lon <= bounds[2] && lat >= bounds[1] && lat <= bounds[3];
  const rows = [];
  for (const shop of shops) {
    const point = Array.isArray(shop.coordinates) && shop.coordinates.length === 2 &&
      shop.coordinates.every(Number.isFinite) ? shop.coordinates : null;
    if (selected ? !selected.has(shop.id) : point ? !inside(point) : !/大倉山|[oō]kurayama\b/iu.test(shop.area || "")) continue;
    const { weekly, exceptions } = openingHoursSpecification(shop.hours);
    rows.push({
      id: shop.id, name: shop.name, category: shop.cuisine, coordinates: point && inside(point) ? point : null,
      ...(demoCoordinates(shop) && { demoPin: true }),
      address: shop.address || "", description: shop.description || "",
      regular: typeof shop.hours === "string" ? shop.hours : shop.hours?.regular || "",
      weekly, exceptions, pageUrl: shop.pageUrl,
      ...(shop.reservationEnabled && shop.reservationUrl && { reservationUrl: shop.reservationUrl }),
    });
  }
  return Buffer.from(JSON.stringify(rows));
}

export function manifest(files, asOf, area = defaultTown) {
  const fields = { areaId: area.id, areaName: area.name, formatVersion: 1, homePage: true,
    defaultAreaId: defaultTown.id, bounds: area.bounds, timeZone: "Asia/Tokyo", files };
  const totalBytes = files.reduce((n, f) => n + f.size, 0);
  if (totalBytes > 10_000_000) throw new Error("Town pack exceeds 10 MB");
  return { ...fields, version: digest(JSON.stringify(fields)), asOf, totalBytes };
}

export function packContents(template, shops, area, home) {
  const bodies = new Map([["shops.json", publicSnapshot(shops, area)]]);
  if (home) bodies.set("index.html", home);
  const files = template.files.map(file => {
    if (file.name.endsWith(".pmtiles")) return { ...file, ...area.map, name: townPaths(area.id).mapFile };
    return bodies.has(file.name) ? fileEntry(file.name, bodies.get(file.name)) : file;
  });
  return { bodies, pack: manifest(files, new Date().toISOString(), area) };
}

// The public registry can change independently of the server image. Keep a few pinned
// snapshots so an update between confirmation and download cannot change those bytes.
export function livePack(template, publishedShops, publishedHome, getArea = async () => defaultTown) {
  const snapshots = new Map();
  let latest = template;
  async function current() {
    const area = await getArea();
    const [shops, home] = await Promise.all([publishedShops(), publishedHome?.(area)]);
    const { bodies, pack: next } = packContents(template, shops, area, home);
    if (latest.version !== next.version) latest = next;
    for (const file of next.files.filter(f => bodies.has(f.name))) {
      const key = file.name + ":" + file.sha256;
      snapshots.delete(key);
      snapshots.set(key, bodies.get(file.name));
    }
    while (snapshots.size > 16) snapshots.delete(snapshots.keys().next().value);
    return latest;
  }
  return async function serve(req, res, url) {
    if (!["GET", "HEAD"].includes(req.method)) return false;
    let body;
    if (url.pathname === "/town-pack/manifest.json") body = JSON.stringify(await current());
    else if (url.pathname === "/town-pack/shops.json" || publishedHome && url.pathname === "/town-pack/index.html") {
      const key = url.pathname.slice("/town-pack/".length) + ":" + url.searchParams.get("v");
      if (!snapshots.has(key)) await current();
      body = snapshots.get(key);
    } else return false;
    res.writeHead(body ? 200 : 409, { "Content-Type": url.pathname.endsWith(".html") ? "text/html; charset=utf-8" : "application/json", "Cache-Control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : body);
    return true;
  };
}
