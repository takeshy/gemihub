import { test } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../server/store.ts";
import { sample } from "../server/domain.ts";
import { equal } from "../server/auth.ts";

test("only real bookings and live payments keep My Page on an information-only storefront", async () => {
  const store = new Store(":memory:");
  const shop = await store.createShop("owner@example.test");
  shop.published = { ...sample, industry: "other", reservationsEnabled: false };
  await store.saveShop(shop);
  const checkout = (id: string, phase: string) => store.put("checkout", id, { id, shopId: shop.id, phase, booking: { id, shopId: shop.id } });
  await checkout("expired", "expired");
  await checkout("failed", "failed");
  await store.put("slotWish", "wish", { id: "wish", shopId: shop.id });
  assert.equal(await store.hasPreviousBookings(shop), false);
  await checkout("pending", "capturing");
  assert.equal(await store.hasPreviousBookings(shop), true);

  const other = await store.createShop("other@example.test");
  other.published = { ...sample, industry: "other", reservationsEnabled: false };
  await store.saveShop(other);
  // A booking written earlier in the same transaction counts too.
  assert.equal(await store.transaction(async () => {
    await store.saveBooking({ id: "b", shopId: other.id } as never);
    return store.hasPreviousBookings(other);
  }), true);
});

test("secret comparison rejects strings whose UTF-8 lengths differ instead of throwing", () => {
  assert.equal(equal("aé", "ab"), false);
  assert.equal(equal("same", "same"), true);
});
