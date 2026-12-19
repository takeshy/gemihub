import { tr } from "../shared/i18n.ts";
import { randomBytes } from "node:crypto";
import { digest, equal, login } from "./auth.ts";
import { isArchivedShop, type Store, type User } from "./store.ts";
import type { ServerResponse } from "node:http";

type Ticket = { shopId: string; owner: string; operator: string; expires: number };
function fail(status: number, message: string): never { throw Object.assign(new Error(message), { status }); }

/** This integration can only open the explicitly configured Num05 demo shop. */
export function parentLogin(store: Store, env = process.env, now = () => Date.now()) {
  const target = async () => {
    const id = env.NUM05_PROXY_SHOP_ID || "";
    if (!/^[a-f0-9-]{36}$/.test(id)) fail(404, tr("見つかりません"));
    const shop = await store.shop(id);
    if (!shop || isArchivedShop(shop) || shop.published?.name !== "Num05" || shop.domain !== "nail.takeshy.work" || !shop.domainVerified) fail(404, tr("見つかりません"));
    return shop;
  };
  return {
    async issue(authorization: string, input: unknown, appOrigin: string) {
      const secret = env.NUM05_PROXY_LOGIN_SECRET || "";
      if (secret.length < 32 || !equal(digest(authorization), digest(`Bearer ${secret}`))) fail(404, tr("見つかりません"));
      const operator = (input as { operator?: unknown })?.operator;
      if (typeof operator !== "string" || operator.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(operator) || Object.keys(input as object).some(key => key !== "operator")) fail(400, tr("依頼元を確認できません"));
      const shop = await target();
      const ticket = randomBytes(32).toString("base64url");
      await store.put("parentLogin", digest(ticket), { shopId: shop.id, owner: shop.owner, operator, expires: now() + 60000 } satisfies Ticket);
      return { loginUrl: `${appOrigin}/auth/parent-login?ticket=${ticket}` };
    },
    async redeem(ticket: string, res: ServerResponse) {
      if ((env.NUM05_PROXY_LOGIN_SECRET || "").length < 32 || !/^[A-Za-z0-9_-]{43}$/.test(ticket)) fail(400, tr("代理ログインの有効期限が切れました"));
      const value = await store.take<Ticket>("parentLogin", digest(ticket));
      const shop = await target();
      if (!value || value.expires <= now() || value.shopId !== shop.id || value.owner !== shop.owner) fail(400, tr("代理ログインの有効期限が切れました"));
      const user: User = { email: shop.owner, name: tr("Num05（代理ログイン）"), role: "owner", shopId: shop.id, proxyShopId: shop.id };
      await login(store, res, user, now() + 3600000);
      console.info(JSON.stringify({ event: "num05_proxy_login", shopId: shop.id, operator: value.operator, at: new Date(now()).toISOString() }));
      return `/?tab=bookings&shop=${shop.id}&lang=ja`;
    },
  };
}

export function proxyPathAllowed(user: User | undefined, path: string) {
  if (!user?.proxyShopId || !path.startsWith("/api/")) return true;
  return ["/api/session", "/api/logout", "/api/workspace"].includes(path) || path === `/api/shops/${user.proxyShopId}` || path.startsWith(`/api/shops/${user.proxyShopId}/`);
}
