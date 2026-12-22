// Existing Okurayama downloads keep their town-specific cache after becoming the default.
export const defaultTown = { id: "okurayama", name: "大倉山", bounds: [139.6205, 35.516, 139.639, 35.529] };
export const retiredTownId = "nakazaki";
export function validTownId(id) {
  return typeof id === "string" && id !== retiredTownId && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && id.length <= 48;
}
export function townPaths(id = defaultTown.id) {
  if (!validTownId(id)) throw new Error("Invalid town ID");
  return {
    home: "/?town=" + id,
    savedPath: "/saved/" + id + "/",
    packPath: id === defaultTown.id ? "/town-pack/" : "/town-pack/" + id + "/",
    mapFile: "map.pmtiles",
    control: "gemihub:town:" + id + ":state",
    prefix: "gemihub:town:" + id + ":pack:",
  };
}
export function pageTown(url) {
  const id = url.pathname.match(/^\/saved\/([^/]+)\//)?.[1] || url.searchParams.get("town");
  return validTownId(id) ? id : defaultTown.id;
}

export function townDownloadLanguage(lang) {
  return /^en(?:-|$)/i.test(lang) ? "en" : "ja";
}

// One wording for a named town's download button, on the server and in the page.
export function downloadTownLabel(name, language) {
  return language === "en" ? "Download " + name : name + "をダウンロード";
}
// Use the same placeholder online and in the worker.
export function emptyTownPage(html, id) {
  return id === defaultTown.id ? html : html.replaceAll("/?online=1", townPaths(id).home);
}

// Headings for a renamed or added town, in the language of the page they are written into.
export function townHeadings(name, language) {
  return language === "en"
    ? { hero: name + " town guide", title: name + " | Town guide", saved: name + " | Saved guide",
        save: "Save " + name + " over Wi-Fi or mobile data to browse its map and shop details offline." }
    : { hero: name + "の街案内", title: name + " | 街案内", saved: name + " | 保存した街案内",
        save: name + "をWi-Fiやモバイル通信で保存すると、地図とお店の情報をオフラインでも見られます。" };
}
