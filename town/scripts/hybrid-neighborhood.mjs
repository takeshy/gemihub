export const area = "Okurayama, Yokohama";
export const address = `${area} (fictional restaurant)`;

// Illustrative pins for the fictional seed storefronts, including older town registries.
const demoPins = new Map([
  ["akari", [139.62855, 35.52252]],
  ["trattoria-sole", [139.63010, 35.52360]],
  ["kanton-ryu", [139.63126, 35.52147]],
]);
export function demoCoordinates(shop) {
  const url = URL.parse(shop.pageUrl);
  const hosts = ["hybrid.gemihub.net", "town.example.invalid", "localhost", "127.0.0.1"];
  if (shop.address === address && url && hosts.includes(url.hostname) && url.pathname === `/s/${shop.id}/`)
    return demoPins.get(shop.id);
}
