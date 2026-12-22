import { build } from "esbuild";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { loadTownData } from "./town-mcp.mjs";
import { fileEntry, manifest, publicSnapshot } from "./town-pack.mjs";
import { defaultTown, townPaths } from "../site/town-area.js";
import { savedHomepage } from "./town-home.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const pack = resolve(root, "site/town-pack");
await mkdir(pack, { recursive: true });
const savedDir = resolve(root, "site/saved", defaultTown.id);
await mkdir(savedDir, { recursive: true });
const [empty, css, artwork] = await Promise.all([
  readFile(resolve(root, "offline/empty.html"), "utf8"),
  readFile(resolve(root, "site/style.css"), "utf8"),
  readFile(resolve(root, "site/media/town-guide.webp")),
]);
await writeFile(resolve(savedDir, "index.html"), empty
  .replace("/* town stylesheet */", () => css)
  .replace('src="town-artwork"', () => 'src="data:image/webp;base64,' + artwork.toString("base64") + '"'));
await build({ absWorkingDir: root, entryPoints: ["offline/sw.js"], outfile: resolve(root, "site/town-sw.js"),
  loader: { ".html": "text" }, bundle: true, format: "iife", target: "safari16" });
// Older installations can still have a registration for the saved directory.
await copyFile(resolve(root, "site/town-sw.js"), resolve(savedDir, "sw.js"));
// Inline the SDK frame into viewer.js so older installed packs can update using the same file list.
const nano = await build({ absWorkingDir: root, entryPoints: ["offline/nano-frame.js"], write: false,
  bundle: true, format: "iife", minify: true, legalComments: "eof", target: "chrome139" });
await build({ absWorkingDir: root, define: { SAVED_NANO_SCRIPT: JSON.stringify(nano.outputFiles[0].text) }, entryPoints: ["offline/viewer.js"], outfile: resolve(pack, "viewer.js"),
  loader: { ".html": "text" }, bundle: true, minify: true, format: "esm", target: ["safari16", "chrome109"], legalComments: "eof" });
await writeFile(resolve(pack, "index.html"), await savedHomepage(resolve(root, "site")));
const { mapFile } = townPaths();
await copyFile(resolve(root, "offline", defaultTown.id + ".pmtiles"), resolve(pack, mapFile));
const notices = ["offline/attribution.txt", "offline/ODbL-1.0.txt", "../node_modules/maplibre-gl/LICENSE.txt", "offline/PMTiles-LICENSE.txt", "../node_modules/fflate/LICENSE"];
await writeFile(resolve(pack, "licenses.txt"), (await Promise.all(notices.map(f => readFile(resolve(root, f), "utf8")))).join("\n\n"));
const { shops } = await loadTownData({ siteDir: resolve(root, "site"), requireRegistry: true });
await writeFile(resolve(pack, "shops.json"), publicSnapshot(shops));
const names = ["index.html", "viewer.js", "viewer.css", "shops.json", mapFile, "licenses.txt"];
const files = await Promise.all(names.map(async name => fileEntry(name, await readFile(resolve(pack, name)))));
const result = manifest(files, new Date().toISOString());
await writeFile(resolve(pack, "manifest.json"), JSON.stringify(result, null, 2) + "\n");
console.log(`Okurayama pack: ${result.totalBytes} bytes (${shops.length} registry entries)`);
