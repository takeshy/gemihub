export const NUM05_REGISTRY_ID = "nail-takeshy-work";
const storefront = "https://nail.takeshy.work/";
const targetOrigin = "https://gemihub.net";
export const NUM05_LOGIN_PAGE = `${targetOrigin}/auth/parent-login`;

export function createNum05Login({ env = process.env, fetch: request = globalThis.fetch } = {}) {
  const configured = () => (env.NUM05_PROXY_LOGIN_SECRET || "").length >= 32;
  return {
    configured,
    async issue(shop, operator) {
      if (!configured()) throw Object.assign(new Error("Num05の代理ログインが設定されていません。"), { status: 503 });
      if (shop?.id !== NUM05_REGISTRY_ID || shop.pageUrl !== storefront) throw Object.assign(new Error("代理ログインはNum05だけ利用できます。"), { status: 404 });
      const response = await request(`${targetOrigin}/api/parent-login/num05`, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
        headers: { "Content-Type": "application/json", Origin: targetOrigin, Authorization: `Bearer ${env.NUM05_PROXY_LOGIN_SECRET}` },
        body: JSON.stringify({ operator: operator.email }),
      });
      if (!response.ok) { await response.body?.cancel(); throw Object.assign(new Error("Num05の代理ログインを開始できませんでした。もう一度お試しください。"), { status: 502 }); }
      const { loginUrl } = await response.json();
      const url = new URL(loginUrl);
      if (url.origin + url.pathname !== NUM05_LOGIN_PAGE || url.username || url.password || url.hash || !/^[A-Za-z0-9_-]{43}$/.test(url.searchParams.get("ticket") || "") || [...url.searchParams.keys()].some(key => key !== "ticket")) throw new Error("代理ログイン先を確認できませんでした。");
      return { loginUrl: url.href };
    },
  };
}
