// Shop owners build and manage their shops on a separate host; the town keeps this one.
export function shopBuilderOrigin(publicOrigin) {
  const url = new URL(publicOrigin);
  if (url.hostname !== "hybrid.gemihub.net" && url.hostname !== "localhost") return null;
  url.hostname = `shop.${url.hostname}`;
  return url.origin;
}

export function legacyOwnerLink(url, method) {
  const params = url.searchParams;
  return url.pathname === "/" && ["GET", "HEAD"].includes(method) && params.has("shop") &&
    !params.has("guide") && !params.has("town") && !["shop", "reserve"].includes(params.get("view"));
}
