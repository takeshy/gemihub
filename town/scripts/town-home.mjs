// Project the published town homepage into the pack. Keep its layout and replace
// only the interactive slots that ordinarily start online services.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { defaultTown, downloadTownLabel, townDownloadLanguage, townHeadings, townPaths } from "../site/town-area.js";
import { parse, parseFragment, serialize } from "parse5";

const attr = (node, key) => node?.attrs?.find(a => a.name === key)?.value;
function* descendants(node) {
  for (const child of node.childNodes || []) {
    yield child;
    yield* descendants(child);
  }
}
const classes = n => (attr(n, "class") || "").split(/\s+/);
const controls = parseFragment(await readFile(new URL("../offline/controls.html", import.meta.url), "utf8"));
const slot = name => parseFragment(serialize(controls.childNodes.find(n => attr(n, "id") === name).content)).childNodes;
// Edited layouts may drop any of these nodes: rewrite only the ones still present.
function setText(node, value) {
  if (node) node.childNodes = [{nodeName:"#text", value, parentNode:node}];
}
function setAttr(node, name, value) {
  if (!node?.attrs) return;
  const existing = node.attrs.find(a => a.name === name);
  if (existing) existing.value = value;
  else node.attrs.push({name, value});
}

const pageLanguage = nodes => townDownloadLanguage(attr(nodes.find(n => n.tagName === "html"), "lang"));

// Render the town selection into the online document. Opening a page does not fetch pack metadata.
export function publicTownHomepage(html, area, towns) {
  if (area.revision === "initial" && towns.length === 1 && !area.shopIds) return html;
  const doc = parse(html);
  const nodes = [...descendants(doc)];
  const id = key => nodes.find(n => attr(n, "id") === key);
  const button = id("town-download");
  const box = nodes.find(n => classes(n).includes("town-save"));
  const {savedPath} = townPaths(area.id);
  let languageNode = button;
  while (languageNode && attr(languageNode, "lang") === undefined) languageNode = languageNode.parentNode;
  setAttr(button, "data-town-name", area.name);
  setText(button, downloadTownLabel(area.name, townDownloadLanguage(attr(languageNode, "lang"))));
  setAttr(id("town-open"), "href", savedPath);
  if (area.shopIds) setAttr(nodes.find(n => n.tagName === "body"), "data-town-shops", JSON.stringify(area.shopIds));
  if (area.id !== defaultTown.id || area.name !== defaultTown.name) {
    const words = townHeadings(area.name, pageLanguage(nodes));
    if (id("hero-title")) setText(id("hero-title"), words.hero);
    setText(nodes.find(n => n.tagName === "title"), words.title);
    const info = box && [...descendants(box)].find(n => n.tagName === "p");
    setText(info, words.save);
  }
  if (towns.length > 1) {
    const nav = parseFragment('<nav class="town-links" aria-label="Town guides"></nav>').childNodes[0];
    for (const item of towns) {
      const link = parseFragment("<a></a>").childNodes[0];
      setAttr(link, "href", townPaths(item.id).home);
      if (area.shopIds && item.id === area.id) setAttr(link, "aria-current", "page");
      setText(link, item.name);
      nav.childNodes.push(link);
    }
    const parent = box || button?.parentNode || nodes.find(n => n.tagName === "body");
    nav.parentNode = parent;
    parent.childNodes.push(nav);
  }
  return serialize(doc);
}

export async function savedHomepage(site, published = site, area = defaultTown) {
  const doc = parse(await readFile(join(published, "index.html"), "utf8"));
  const { savedPath, home } = townPaths(area.id);
  const nodes = [...descendants(doc)];
  const id = name => nodes.find(n => attr(n, "id") === name);
  const head = nodes.find(n => n.tagName === "head");
  const body = nodes.find(n => n.tagName === "body");
  const header = nodes.find(n => classes(n).includes("site-header"));
  const navigation = header && (header.childNodes.find(n => n.tagName === "nav") || header);
  (navigation || body).childNodes.push(...slot("back"));
  const assistant = id("assistant");
  const manage = nodes.find(n => classes(n).includes("town-save"));
  // Previously published layouts may still have the download panel outside the assistant.
  if (manage) manage.parentNode.childNodes = manage.parentNode.childNodes.filter(n => n !== manage);
  assistant.childNodes = [...assistant.childNodes.filter(n => classes(n).includes("section-heading")),
    ...slot("question"), ...slot("management")];
  const tools = nodes.find(n => classes(n).includes("shop-directory-tools"));
  tools.parentNode.childNodes.splice(tools.parentNode.childNodes.indexOf(tools), 1, ...slot("search"));
  const map = id("shop-directory-map");
  map.childNodes = [id("shop-map-heading"), ...slot("map")];
  id("shop-list").childNodes = [];
  const design = nodes.find(n => n.tagName === "link" && /^\.\/design-[a-f0-9]{20}\.css$/.test(attr(n, "href")));
  head.childNodes = head.childNodes.filter(n => n.tagName === "title" || n.tagName === "meta" && !attr(n, "http-equiv"));
  head.childNodes.push(...parseFragment('<link rel="icon" href="data:,"><link rel="stylesheet" href="/saved/nakazaki/viewer.css"><script type="module" src="/saved/nakazaki/viewer.js"></script>').childNodes);
  if (design) {
    const css = await readFile(join(published, attr(design, "href")), "utf8");
    const style = parseFragment("<style></style>").childNodes[0];
    style.childNodes.push({nodeName:"#text", value:css.replace(/<\/style/gi, "<\\/style")});
    head.childNodes.push(style);
  }
  // Only embed heading artwork from the public site and the editor's uploaded images.
  // External image URLs and online scripts must never start downloads on open.
  for (const n of [...descendants(body)]) {
    if (["script","iframe","noscript"].includes(n.tagName) || attr(n,"id") === "shop-view-header") {
      n.parentNode.childNodes = n.parentNode.childNodes.filter(child => child !== n);
    } else if (n.tagName === "img") {
      const path = (attr(n,"src") || "").replace(/^(?:\.\/|\/)/, "");
      n.attrs = n.attrs.filter(a => !["src","srcset"].includes(a.name));
      if (path === "media/town-guide.webp" || /^page-images\/[a-f0-9]{64}\.webp$/.test(path)) {
        const bytes = await readFile(join(path.startsWith("media/") ? site : published, path));
        n.attrs.push({name:"src", value:"data:image/webp;base64," + bytes.toString("base64")});
      }
    } else if (n.tagName === "a" && attr(n,"href") === "./") {
      n.attrs.find(a => a.name === "href").value = "/";
    }
  }
  if (area.id !== defaultTown.id || area.name !== defaultTown.name) {
    const words = townHeadings(area.name, pageLanguage(nodes));
    if (id("hero-title")) setText(id("hero-title"), words.hero);
    setText(nodes.find(n => n.tagName === "title"), words.saved);
  }
  for (const n of descendants(doc)) {
    if (area.id !== defaultTown.id && n.nodeName === "#text" && n.value.includes("near Nakazakicho Station"))
      n.value = n.value.replace("near Nakazakicho Station", () => "in " + area.name);
    for (const a of n.attrs || []) {
      if (["src", "href"].includes(a.name) && a.value.startsWith("/saved/nakazaki/"))
        a.value = savedPath + a.value.slice("/saved/nakazaki/".length);
      if (a.name === "href" && area.id !== defaultTown.id && ["/", "/?online=1"].includes(a.value)) a.value = home;
      if (a.name === "aria-label" && a.value === "Map of Nakazakicho") a.value = "Map of " + area.name;
    }
  }
  body.childNodes.unshift(...slot("status"));
  return Buffer.from(serialize(doc));
}
