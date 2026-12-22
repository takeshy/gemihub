import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Store } from "./store.ts";
import { bucketStorefrontFiles, memoryStorefrontFiles } from "./storefront-files.ts";
import type { Release } from "../town/scripts/production.mjs";

/** Reuse gemihub's private object bucket and switch the release pointer in Firestore last. */
export function createTown(store: Store, shopOrigin: string, siteDomain: string, samples = false) {
  const host = "town." + siteDomain;
  const origin = "https://" + host;
  const sampleHost = samples ? "sample." + siteDomain : undefined;
  async function loadSamples() {
    const { createSamples } = await import("../town/samples/index.ts");
    return createSamples("https://" + sampleHost);
  }
  let sampleApp: ReturnType<typeof loadSamples> | undefined;
  const getSamples = () => sampleApp ??= loadSamples().catch(error => { sampleApp = undefined; throw error; });
  const files = store.memory ? memoryStorefrontFiles(store) : bucketStorefrontFiles();
  const current = () => store.get<Release>("setting", "townRelease");
  async function publish(previous: string | undefined, entries: Release["entries"]) {
    const release = { revision: randomUUID(), entries };
    await store.locked("town-publication", async () => {
      if ((await current())?.revision !== previous) throw new Error("Concurrent town update");
      await store.put("setting", "townRelease", release);
    });
    return release;
  }

  // Only town requests need its runtime. A failed restore must not affect shop operations.
  async function load() {
    const { mountTown } = await import("../town/scripts/production.mjs");
    return mountTown({ origin, shopOrigin, files, current, publish,
      samples: sampleHost ? (await getSamples()).rows : undefined });
  }
  let pending: ReturnType<typeof load> | undefined;
  const ready = () => pending ??= load().catch(error => { pending = undefined; throw error; });
  return {
    origin, host, sampleHost,
    async close() {
      if (pending) await (await pending).close();
      if (sampleApp) await (await sampleApp).close();
    },
    async sample(req: IncomingMessage, res: ServerResponse) {
      (await getSamples()).serve(req, res);
    },
    async serve(req: IncomingMessage, res: ServerResponse, url: URL) {
      await (await ready()).serve(req, res, url);
    },
    async admin(req: IncomingMessage, res: ServerResponse, email: string) {
      await (await ready()).admin(req, res, email);
    },
  };
}
export type Town = ReturnType<typeof createTown>;
