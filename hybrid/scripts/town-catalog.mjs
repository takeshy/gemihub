// Operator data is separate from the public site. A town revision is committed by one atomic rename.
import { readFile, readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { bytesToHeader, TileType, Compression, PMTiles } from "pmtiles";
import { defaultTown, validTownId } from "../site/town-area.js";
import { atomicWrite } from "../admin/store.mjs";
import { digest } from "./town-pack.mjs";

async function inspectMap(bytes) {
  if (bytes.length < 127 || bytes.toString("ascii", 0, 7) !== "PMTiles" || bytes[7] !== 3)
    throw Error("PMTiles v3 のラスター地図をアップロードしてください。");
  const header = bytesToHeader(Uint8Array.from(bytes.subarray(0, 127)).buffer);
  const { minLon, minLat, maxLon, maxLat } = header;
  if (!(minLon >= -180 && minLon < maxLon && maxLon <= 180 && minLat >= -85.05113 && minLat < maxLat && maxLat <= 85.05113) ||
      ![TileType.Png, TileType.Jpeg, TileType.Webp].includes(header.tileType) ||
      header.tileCompression !== Compression.None || !header.tileDataLength || !header.rootDirectoryLength ||
      header.minZoom > header.maxZoom || header.maxZoom > 22)
    throw Error("地図には有効な範囲と、PNG・JPEG・WebP のラスタータイルが必要です。");
  for (const key of ["rootDirectory", "jsonMetadata", "leafDirectory", "tileData"]) {
    if (header[key + "Offset"] + header[key + "Length"] > bytes.length) throw Error("PMTiles ファイルが途中で切れています。");
  }
  const archive = new PMTiles({getKey: () => "uploaded-map", getBytes: async (offset, length) =>
    ({ data: Uint8Array.from(bytes.subarray(offset, offset + length)).buffer })});
  const scale = 2 ** header.minZoom;
  const lon = (minLon + maxLon) / 2, lat = (minLat + maxLat) * Math.PI / 360;
  const tile = await archive.getZxy(header.minZoom, Math.floor((lon + 180) / 360 * scale),
    Math.floor((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * scale));
  if (!tile?.data.byteLength) throw Error("徒歩用地図が街の中心を含んでいません。");
  return [minLon, minLat, maxLon, maxLat];
}

// Republishing with this revision replaces a record that could not be read.
const brokenRevision = "unreadable";

export function townCatalog(root) {
  const dir = join(root, "admin/offline-towns");
  let writes = Promise.resolve();
  async function get(id) {
    if (!validTownId(id)) return null;
    try {
      const area = JSON.parse(await readFile(join(dir, id + ".json"), "utf8"));
      const bounds = area?.bounds;
      const map = area?.map;
      // Old selections came directly from the registry. Their IDs are opaque keys.
      const bundledBounds = defaultTown.bounds.every((coordinate, index) => coordinate === bounds?.[index]);
      if (map && map.size === undefined && typeof map.sha256 === "string" && /^[0-9a-f]{64}$/.test(map.sha256)) {
        const binary = await stat(mapPath(id, map.sha256)).catch(error => { if (error.code !== "ENOENT") throw error; });
        if (binary?.isFile()) map.size = binary.size;
      }
      if (area?.id !== id || typeof area.name !== "string" || !area.name.trim() || area.name.length > 80 ||
          typeof area.revision !== "string" || !area.revision.trim() || area.revision === brokenRevision ||
          !(area.shopIds === null || Array.isArray(area.shopIds) && area.shopIds.every(shop => typeof shop === "string" && shop.trim())) ||
          !Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite) ||
          !(bounds[0] >= -180 && bounds[0] < bounds[2] && bounds[2] <= 180 &&
            bounds[1] >= -85.05113 && bounds[1] < bounds[3] && bounds[3] <= 85.05113) ||
          !(map == null && bundledBounds || map && Number.isSafeInteger(map.size) && map.size >= 127 &&
            typeof map.sha256 === "string" && /^[0-9a-f]{64}$/.test(map.sha256))) {
        throw Error("街の公開データの形式が不正です。");
      }
      return area;
    }
    catch (error) {
      if (error.code !== "ENOENT") throw error;
      return id === defaultTown.id ? { ...defaultTown, revision: "initial", shopIds: null } : null;
    }
  }
  async function list({ includeBroken = false } = {}) {
    const files = await readdir(dir).catch(error => { if (error.code === "ENOENT") return []; throw error; });
    // Ignore stray files (backups, other names) so they cannot hide or break the published towns.
    const ids = new Set([defaultTown.id, ...files.filter(f => f.endsWith(".json")).map(f => f.slice(0, -5)).filter(validTownId).sort()]);
    // One unreadable record must not hide the other towns. The operator sees it marked as broken and can republish over it.
    const areas = await Promise.all([...ids].map(id => get(id).catch(error => {
      console.error(`Town ${id} could not be read:`, error.message);
      return includeBroken ? { id, name: id, broken: true, revision: brokenRevision } : null;
    })));
    return areas.filter(Boolean);
  }
  function mapPath(id, hash) {
    if (!validTownId(id) || !/^[0-9a-f]{64}$/.test(hash)) throw Error("地図の版が不正です。");
    return join(dir, id, hash + ".pmtiles");
  }
  async function publish(input, shops, checkSize) {
    if (!input || !validTownId(input.id) || typeof input.name !== "string" || !input.name.trim() ||
        input.name.length > 80 || !(Array.isArray(input.shopIds) || input.shopIds === null)) throw Error("街のID・名前・掲載するお店を入力してください。");
    const previous = await get(input.id).catch(() => ({ id: input.id, broken: true, revision: brokenRevision }));
    if ((previous?.revision || null) !== input.revision)
      throw Object.assign(Error("この街案内は別の操作で更新されました。読み込み直してから公開してください。"), { status: 409 });
    // null keeps a town on its area and bounds rule, so later shops in the area still join it.
    if (input.shopIds === null && (!previous || previous.broken || previous.shopIds))
      throw Error("街のID・名前・掲載するお店を入力してください。");
    const ids = new Set(shops.map(s => s.id));
    if (input.shopIds && !input.shopIds.every(id => ids.has(id))) throw Error("現在公開中の店舗一覧からお店を選んでください。");
    const area = { id: input.id, name: input.name.trim(), shopIds: input.shopIds && [...new Set(input.shopIds)], revision: randomUUID() };
    let bytes;
    if (input.mapBase64 !== undefined) {
      if (typeof input.mapBase64 !== "string" || input.mapBase64.length > 13_333_336) throw Error("地図は10 MB以内にしてください。");
      bytes = Buffer.from(input.mapBase64, "base64");
      area.bounds = await inspectMap(bytes);
      area.map = { size: bytes.length, sha256: digest(bytes) };
    } else {
      if (!previous?.bounds) throw Error("新しい街の PMTiles 地図を選んでください。");
      area.bounds = previous.bounds;
      if (previous.map) area.map = previous.map;
    }
    await checkSize(area);
    if (bytes) await atomicWrite(mapPath(area.id, area.map.sha256), bytes);
    await atomicWrite(join(dir, area.id + ".json"), JSON.stringify(area));
    if (area.map?.sha256 === previous?.map?.sha256) return area;
    // Keep the current map and the one just replaced (for downloads already in progress); drop the rest.
    const keep = new Set([area.map?.sha256, previous?.map?.sha256].filter(Boolean).map(hash => hash + ".pmtiles"));
    // The revision is already committed, so a failed cleanup must not report the publish as failed.
    await readdir(join(dir, area.id)).then(maps => Promise.all(maps
      .filter(name => /^[0-9a-f]{64}\.pmtiles$/.test(name) && !keep.has(name))
      .map(name => rm(join(dir, area.id, name), { force: true })))).catch(() => {});
    return area;
  }
  return { get, list, mapPath, publish(input, shops, checkSize) {
    const operation = writes.then(() => publish(input, shops, checkSize));
    writes = operation.catch(() => {});
    return operation;
  }};
}
