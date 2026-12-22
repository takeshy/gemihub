import { build } from "esbuild";
import { copyFile, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
// Only web SDK identifiers may be bundled. Never copy a server credential file.
const input = await readFile(new URL("../firebase.public.json", import.meta.url), "utf8").catch(error => {
  if (error.code !== "ENOENT") throw error;
  return readFile(new URL("../firebase.public.example.json", import.meta.url), "utf8");
});
const { firebase, appCheckSiteKey, cloudModel } = JSON.parse(input);
const fields = ["apiKey", "projectId", "appId", "authDomain", "messagingSenderId"];
const web = Object.fromEntries(fields.map(key => [key, firebase[key] || ""]));
if (![...Object.values(web), appCheckSiteKey, cloudModel].every(value => typeof value === "string"))
  throw new Error("Invalid Firebase web configuration");
await writeFile(new URL("../site/hybrid-config.json", import.meta.url),
  JSON.stringify({ firebase: web, appCheckSiteKey, cloudModel, demo: true }));
await build({ absWorkingDir: root, entryPoints: ["hybrid/browser.js"], outfile: "site/hybrid.bundle.js",
  bundle: true, format: "esm", platform: "browser", target: "chrome139", minify: true, legalComments: "eof" });
await copyFile(new URL("../hybrid/style.css", import.meta.url), new URL("../site/hybrid.css", import.meta.url));
// The shop server serves the same artifacts from site/, without duplicating SDKs.
await build({ absWorkingDir: root, entryPoints: ["hybrid/device-guide.js"], outfile: "site/device-guide.js",
  bundle: true, format: "esm", platform: "browser", target: "es2022", external: ["./shop-registry.js"] });
console.log("Built town AI browser modules.");
