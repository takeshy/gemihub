import type { IncomingMessage, ServerResponse } from "node:http";
import type { StorefrontFiles } from "../../server/storefront-files.ts";

export type Release = { revision: string; entries: { path: string; hash: string }[] };
export function mountTown(options: {
  origin: string;
  shopOrigin: string;
  samples?: Awaited<ReturnType<typeof import("../samples/index.ts").createSamples>>["rows"];
  files: StorefrontFiles;
  current(): Promise<Release | undefined>;
  publish(previous: string | undefined, entries: Release["entries"]): Promise<Release>;
}): Promise<{
  close(): Promise<void>;
  serve(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void>;
  admin(req: IncomingMessage, res: ServerResponse, email: string): Promise<void>;
}>;
