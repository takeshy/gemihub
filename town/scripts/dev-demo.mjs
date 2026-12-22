import { build } from "vite";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";
import { applyPublishedDesign } from "../admin/site-design.mjs";
import { buildSite } from "./build.mjs";

await build({ configFile: fileURLToPath(new URL("../admin/editor/vite.config.mjs", import.meta.url)) });

// Vite sets NODE_ENV to production during the admin build. The three children are development servers.
process.env.NODE_ENV = "development";
const root = fileURLToPath(new URL("../", import.meta.url));
const shop = fileURLToPath(new URL("../../", import.meta.url));
const port = (key, fallback) => {
  const value = Number(process.env[key] || fallback);
  if (!Number.isInteger(value) || value < 1 || value > 65535) throw new Error(`${key} must be a port from 1 to 65535`);
  return String(value);
};
const finderPort = port("FINDER_PORT", 8090);
const adminPort = port("ADMIN_PORT", 8091);
const shopPort = port("SHOP_PORT", 8092);
if (new Set([finderPort, adminPort, shopPort]).size !== 3) throw new Error("The three services need different ports");

console.log(`お店さがし: http://localhost:${finderPort}/`);
console.log(`街案内の管理: http://127.0.0.1:${adminPort}/`);
console.log(`店主の管理: http://127.0.0.1:${shopPort}/ (メモリ内のデータ)`);

// Build the local directory against the selected shop port without changing the
// tracked registry, the published site or the operator's administration files.
const demo = join(root, "tmp", "town-" + shopPort);
const shopOrigin = `http://127.0.0.1:${shopPort}`;
await mkdir(join(demo, "admin"), { recursive: true });
for (const folder of ["src", "vendor", "site"]) {
  await cp(join(root, folder), join(demo, folder), { recursive: true,
    filter: path => !["shops.json", "chat-documents.json", "chat-document-files"].some(file => path === join(root, "site", file)) });
}
const registry = join(demo, "site", "shops.json");
const shops = JSON.parse(await readFile(registry, "utf8").catch(error => {
  if (error.code !== "ENOENT") throw error;
  return readFile(join(root, "site/shops.json"), "utf8");
}));
for (const entry of shops.shops) {
  for (const key of ["pageUrl", "networkUrl", "reservationUrl"]) {
    if (entry[key] && new URL(entry[key]).origin === "http://127.0.0.1:3000")
      entry[key] = entry[key].replace("http://127.0.0.1:3000", shopOrigin);
  }
}
await writeFile(registry, JSON.stringify(shops, null, 2) + "\n", { flag: "wx" }).catch(error => {
  if (error.code !== "EEXIST") throw error;
});
await buildSite({ root: pathToFileURL(demo + sep), stdio: "pipe" });

await applyPublishedDesign({ root: demo, sourceRoot: root });

const children = new Set();
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill("SIGTERM");
  const timer = setTimeout(() => { for (const child of children) child.kill("SIGKILL"); }, 5000);
  timer.unref();
}
function start(name, args, cwd, env = {}) {
  const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: "inherit" });
  children.add(child);
  child.on("error", error => { console.error(`${name}: ${error.message}`); stop(1); });
  child.on("exit", (code, signal) => {
    children.delete(child);
    if (!stopping) { console.error(`${name} stopped (${signal || code})`); stop(code || 1); }
  });
}
process.on("SIGINT", () => stop(130));
process.on("SIGTERM", () => stop(143));
start("finder", ["--env-file-if-exists=.env", "--import", "tsx", "scripts/serve.mjs", "--port", finderPort], root, { PARENT_ROOT: demo, SHOP_ADMIN_ORIGIN: shopOrigin });
start("admin", ["--env-file-if-exists=.env", "admin/server.mjs"], root, { PARENT_ROOT: demo, ADMIN_PORT: adminPort, SHOP_ADMIN_ORIGIN: shopOrigin, AGENT_PARENT_URL: `http://localhost:${finderPort}` });
start("shop", ["--import", "tsx", "server/index.ts"], shop, {
  SHOP_STORAGE: "gcs", DEMO_MODE: "true", SEED: "town-demo", PORT: shopPort,
  APP_ORIGIN: `http://127.0.0.1:${shopPort}`, AGENT_PARENT_URL: `http://localhost:${finderPort}`,
  PARENT_MAIL_URL: process.env.PARENT_MAIL_URL || `http://127.0.0.1:${adminPort}/api/internal/mail`,
  PARENT_SHOPS_URL: process.env.PARENT_SHOPS_URL || `http://127.0.0.1:${adminPort}/api/internal/shops`,
});
