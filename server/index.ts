import { serviceName } from "../shared/brand.ts";
import { allowDemoShoppers, origin } from "./auth.ts";
import { createApp } from "./app.ts";
import { Store } from "./store.ts";
if (process.env.NODE_ENV === "production") {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)
    throw new Error("SESSION_SECRET must contain at least 32 characters");
  if (!process.env.APP_ORIGIN?.startsWith("https://"))
    throw new Error("APP_ORIGIN must use HTTPS");
  if (process.env.DEMO_MODE === "true")
    throw new Error("DEMO_MODE must be disabled in production");
  if (process.env.JUDGE_INVITE && process.env.PAYPAL_ENVIRONMENT === "live")
    throw new Error("Judge access requires the PayPal sandbox");
}
allowDemoShoppers();
const port = Number(process.env.PORT || 3000);
const store = new Store();
if (process.env.SEED === "restaurant-demo" || process.env.SEED === "town-demo") {
  if (!store.memory) throw new Error("SEED requires DEMO_MODE=true for demo shops and reservations");
  const { seedRestaurantDemo } = await import("../scripts/seed-restaurant-demo.ts");
  const town = process.env.SEED === "town-demo" ? await import("../town/scripts/hybrid-storefront-seeds.ts") : undefined;
  const seeded = await seedRestaurantDemo(store, undefined, undefined, town?.demoAddress);
  if (town) await town.seedDemoStorefronts(store);
  console.log(`Demo restaurants: ${seeded.shops.join(", ")} (tonight ${seeded.today}, banquet day ${seeded.banquetDate})`);
}
const town = process.env.TOWN_ENABLED === "true" && process.env.SITE_DOMAIN
  ? (await import("./town.ts")).createTown(store, origin(), process.env.SITE_DOMAIN, process.env.TOWN_SAMPLES === "true")
  : undefined;
if (town) process.env.AGENT_PARENT_URL = town.origin;
const server = createApp(town ? { store, fictionalDemo: false, town } : store);
server.listen(port, "0.0.0.0", () =>
  console.log(`${serviceName}: ${origin()} (port ${port})`),
);
let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    if (stopping) return;
    stopping = true;
    server.close(() => {
      void Promise.all([town?.close(), store.close()]).then(() => process.exit(0), error => {
        console.error(error);
        process.exit(1);
      });
    });
  });
