import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createApp, useCloudFiles } from "../server/app.ts";
import { Store } from "../server/store.ts";

test("a public storefront bucket alone never moves private Drive files", t => {
  const saved = process.env;
  process.env = { ...saved, STOREFRONT_BUCKET: "public-pages", SHOP_STORAGE: "", SHOP_FILES_BUCKET: "" };
  t.after(() => { process.env = saved; });
  assert.equal(useCloudFiles({ memory: false }), false);
  process.env.SHOP_FILES_BUCKET = "private";
  assert.equal(useCloudFiles({ memory: false }), true);
  process.env.SHOP_STORAGE = "drive";
  assert.equal(useCloudFiles({ memory: false }), false);
  process.env.SHOP_STORAGE = "unknown";
  assert.throws(() => useCloudFiles({ memory: false }), /SHOP_STORAGE/);
});

for (const storage of ["drive", "gcs"]) {
  test(`owner login and policy match the ${storage} backend`, async t => {
    const saved = process.env;
    process.env = { ...saved, SHOP_STORAGE: storage, GOOGLE_CLIENT_ID: "fixture", DEMO_MODE: "true" };
    t.after(() => { process.env = saved; });
    const store = new Store(":memory:");
    const server = createApp(store);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(async () => {
      server.closeAllConnections();
      server.close();
      await once(server, "close");
      await store.close();
    });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const base = process.env.APP_ORIGIN = `http://127.0.0.1:${address.port}`;
    const session = await (await fetch(base + "/api/session")).json();
    assert.equal(session.fileStorage, storage);
    const auth = await fetch(base + "/auth/google", { redirect: "manual" });
    const scopes = new URL(auth.headers.get("location")!).searchParams.get("scope")?.split(" ");
    assert.equal(scopes?.includes("https://www.googleapis.com/auth/drive.file"), storage === "drive");
    const policy = await (await fetch(base + "/policy?lang=ja")).text();
    assert.match(policy, storage === "drive" ? /Drive/ : /Cloud Storage/);
  });
}
