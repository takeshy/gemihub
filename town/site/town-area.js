// Keep the original town's public URLs and on-device cache names compatible.
export const defaultTown = { id: "nakazaki", name: "Nakazakicho", bounds: [135.499, 34.703, 135.511, 34.712] };
export function validTownId(id) {
  return typeof id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && id.length <= 48;
}
export function townPaths(id = defaultTown.id) {
  if (!validTownId(id)) throw new Error("Invalid town ID");
  const original = id === defaultTown.id;
  return {
    home: "/?town=" + id,
    savedPath: "/saved/" + id + "/",
    packPath: original ? "/town-pack/" : "/town-pack/" + id + "/",
    mapFile: original ? "nakazaki.pmtiles" : "map.pmtiles",
    control: original ? "gemihub-nakazaki-state" : "gemihub:town:" + id + ":state",
    prefix: original ? "gemihub-nakazaki-pack-" : "gemihub:town:" + id + ":pack:",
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
// The saved-page placeholder for a town other than the original, as served online and by the worker.
export function emptyTownPage(html, id) {
  return id === defaultTown.id ? html : html.replaceAll("/?online=1", townPaths(id).home)
    .replaceAll("Saved Nakazakicho guide", "Saved town guide").replaceAll("Nakazakicho", "this town");
}

// Headings for a renamed or added town, in the language of the page they are written into.
export function townHeadings(name, language) {
  return language === "en"
    ? { hero: name + " town guide", title: name + " | Town guide", saved: name + " | Saved guide",
        save: "Save " + name + " over Wi-Fi or mobile data to browse its map and shop details offline." }
    : { hero: name + "の街案内", title: name + " | 街案内", saved: name + " | 保存した街案内",
        save: name + "をWi-Fiやモバイル通信で保存すると、地図とお店の情報をオフラインでも見られます。" };
}
