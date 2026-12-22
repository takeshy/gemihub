// Shared by the installer, saved viewer and service worker.
import { pageTown, townPaths } from "./town-area.js";

const currentTown = () => pageTown(new URL(location.href));
export const savedPath = townPaths().savedPath;
const workerPath = "/town-sw.js?entry=6";
const types = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", txt: "text/plain; charset=utf-8" };

function validate(pack, id) {
  const required = ["index.html", "viewer.js", "viewer.css", townPaths(id).mapFile, "shops.json", "licenses.txt"];
  if (pack?.areaId !== id || pack.formatVersion !== 1 || pack.timeZone !== "Asia/Tokyo" ||
      !Number.isFinite(Date.parse(pack.asOf)) || !/^[a-f0-9]{64}$/.test(pack.version) ||
      !Array.isArray(pack.bounds) || pack.bounds.length !== 4 || !pack.bounds.every(Number.isFinite) ||
      !Array.isArray(pack.files) || pack.files.length !== required.length ||
      !required.every(name => pack.files.some(f => f.name === name)) ||
      !pack.files.every(f => Number.isSafeInteger(f.size) && f.size > 0 && /^[a-f0-9]{64}$/.test(f.sha256)) ||
      pack.files.reduce((n, f) => n + f.size, 0) !== pack.totalBytes || pack.totalBytes > 10_000_000)
    throw new Error("街データの配信形式を確認できません。");
  return pack;
}

export async function checkPack(signal, id = currentTown()) {
  const response = await fetch(townPaths(id).packPath + "manifest.json", { cache: "no-store", signal });
  if (!response.ok) throw new Error("配信情報を取得できません。");
  return validate(await response.json(), id);
}

export async function activePack(id = currentTown()) {
  const { control, prefix, savedPath } = townPaths(id);
  if (!await caches.has(control)) return null;
  const response = await (await caches.open(control)).match(savedPath + "active");
  if (!response) return null;
  const { name, pack } = await response.json();
  validate(pack, id);
  if (!name.startsWith(prefix) || !await caches.has(name)) return null;
  const cache = await caches.open(name);
  const keys = new Set((await cache.keys()).map(key => new URL(key.url).pathname));
  return pack.files.every(file => keys.has(savedPath + file.name)) ? { name, pack, cache } : null;
}

export async function readSavedTown() {
  if (!globalThis.caches) return null;
  const active = await activePack();
  if (!active) return null;
  const response = await active.cache.match(townPaths(active.pack.areaId).savedPath + "shops.json");
  return response && { asOf: active.pack.asOf, shops: await response.json() };
}

async function clean(prefix, keep) {
  for (const name of await caches.keys()) {
    if (name.startsWith(prefix) && name !== keep) await caches.delete(name);
  }
}

export async function hasTownWorker() {
  const reg = await navigator.serviceWorker?.getRegistration("/");
  return reg?.active?.state === "activated" && reg.active.scriptURL === new URL(workerPath, location.origin).href;
}

export async function workerReady() {
  if (await hasTownWorker()) return;
  const reg = await navigator.serviceWorker.register(workerPath, { scope: "/" });
  const worker = reg.installing || reg.waiting || reg.active;
  if (!worker) throw new Error("保存画面を準備できません。");
  await new Promise((resolve, reject) => {
    function changed() {
      if (worker.state === "activated") resolve();
      else if (worker.state === "redundant") reject(new Error("保存画面を準備できません。"));
      else return;
      worker.removeEventListener("statechange", changed);
    }
    worker.addEventListener("statechange", changed);
    changed();
  });
}

async function downloadFile(packPath, file, signal, progress) {
  const response = await fetch(packPath + file.name + "?v=" + file.sha256,
    { signal, cache: "no-store", redirect: "error" });
  if (!response.ok || !response.body) throw new Error("ファイルを取得できません。");
  const reader = response.body.getReader();
  const bytes = new Uint8Array(file.size);
  let offset = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (offset + value.length > bytes.length) {
      await reader.cancel();
      throw new Error("ダウンロードサイズが一致しません。");
    }
    bytes.set(value, offset);
    offset += value.length;
    progress(value.length);
  }
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  if (offset !== file.size || Array.from(hash, b => b.toString(16).padStart(2, "0")).join("") !== file.sha256)
    throw new Error("保存ファイルの照合に失敗しました。");
  const type = types[file.name.split(".").pop()] || "application/octet-stream";
  return new Response(bytes, { headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff" } });
}

export async function installPack(pack, previousVersion, signal, progress) {
  const id = pack.areaId;
  validate(pack, id);
  const { control, prefix, savedPath, packPath } = townPaths(id);
  return navigator.locks.request(control, { signal }, async () => {
    const previous = await activePack(id);
    if (previous?.pack.version === pack.version) { await workerReady(); return; }
    if (previous?.pack.version !== previousVersion) throw new Error("保存版が別のタブで変更されました。");
    await clean(prefix, previous?.name); // Recover partial staging caches after a browser shutdown.
    const name = prefix + crypto.randomUUID();
    try {
      await workerReady();
      const cache = await caches.open(name);
      for (const file of pack.files) {
        const response = await downloadFile(packPath, file, signal, progress);
        await cache.put(savedPath + file.name, response);
      }
      const state = await caches.open(control);
      signal.throwIfAborted();
      await state.put(savedPath + "active", Response.json({ name, pack }));
    } catch (error) {
      await caches.delete(name);
      throw error;
    }
    await clean(prefix, name);
  });
}

export async function deletePack(id = currentTown()) {
  const { control, prefix } = townPaths(id);
  await navigator.locks.request(control, async () => {
    await caches.delete(control);
    await clean(prefix);
  });
}
