export const area = "Nakazakicho, Osaka";
export const address = `${area} (fictional restaurant)`;

// Illustrative pins for the fictional seed storefronts, including older town registries.
const demoPins = new Map([
  ["akari", [135.50405, 34.70762]],
  ["trattoria-sole", [135.50560, 34.70870]],
  ["kanton-ryu", [135.50676, 34.70657]],
]);
export function demoCoordinates(shop) {
  const url = URL.parse(shop.pageUrl);
  const hosts = ["hybrid.gemihub.net", "town.example.invalid", "localhost", "127.0.0.1"];
  if (shop.address === address && url && hosts.includes(url.hostname) && url.pathname === `/s/${shop.id}/`)
    return demoPins.get(shop.id);
}
