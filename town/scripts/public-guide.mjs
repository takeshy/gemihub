import { townCatalog } from "./town-catalog.mjs";
import { townPublisher } from "./town-publisher.mjs";
import { createTownMcpHandler } from "./town-mcp.mjs";
import { join } from "node:path";

export function createGuide(data, shopOrigin, site = join(data, "site")) {
  const published = join(data, "site");
  // Only read public facts for local storefronts on the configured shop server.
  // Never follow registry links or redirects to a different origin.
  const mcp = createTownMcpHandler({
    siteDir: published, publicOrigin: shopOrigin,
    async storefrontFacts(slug) {
      const response = await fetch(new URL(`/s/${slug}/agent/facts.json`, shopOrigin), {
        redirect: "error", signal: AbortSignal.timeout(5000),
      });
      return response.ok ? response.json() : null;
    },
  });
  const serveTown = townPublisher({ site, published, catalog: townCatalog(data), publishedShops: mcp.publishedShops });
  return {
    publishedShops: mcp.publishedShops,
    async handle(req, res, incoming) {
      if (incoming.pathname === "/api/mcp") { await mcp(req, res); return true; }
      if (incoming.pathname === "/shop-public-facts.json" && ["GET", "HEAD"].includes(req.method)) {
        const facts = await mcp.publishedFacts();
        res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-cache" });
        res.end(req.method === "HEAD" ? undefined : JSON.stringify(facts));
        return true;
      }
      return serveTown(req, res, incoming);
    },
  };
}
