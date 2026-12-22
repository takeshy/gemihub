import { allergenLabel, COURSE_LABELS, normalizeShopFilter } from "./finder.js";
import { hasAgent } from "./shop-data.js";

const BATCH_SIZE = 4;
const ASK_PREFERENCES_AT = 15;

// Approval belongs to one search and its exact destinations, never an entire host
// forever. The runtime remains responsible for fetching and executing the peers.
export class ShopInquiries {
  constructor(getPage, review, getUserMessage = () => "") {
    this.getPage = getPage;
    this.review = review;
    this.getUserMessage = getUserMessage;
    this.preferences = { cuisine: null, area: null };
    this.approved = null;
    this.pending = null;
  }

  invalidate() {
    this.approved = null;
    this.pending?.abort();
  }

  reset() {
    this.invalidate();
    this.preferences = { cuisine: null, area: null };
  }

  async confirm({ cuisine, area, expectedVersion, offset = 0, purpose = "reservation", query = "" } = {}) {
    if (this.pending) return { ok: false, reason: "確認先の確認に回答してください。" };
    const page = this.getPage();
    const state = page.getState();
    if (!["reservation", "introduction"].includes(purpose)) return { ok: false, reason: "問い合わせの目的を確認してください。" };
    if (expectedVersion !== state.version || (purpose === "reservation" && !state.valid)) return { ok: false, reason: "最新の条件を確認してください。予約の問い合わせには日時・人数が必要です。" };
    if (typeof query !== "string" || query.length > 140 || (purpose === "introduction" && !query.trim())) return { ok: false, reason: "問い合わせる内容を140文字以内で指定してください。" };
    if (![cuisine, area].every(value => typeof value === "string" && value.length <= 80)) {
      return { ok: false, reason: "ジャンル・場所は文字列で渡してください。指定なしの場合は空文字を使ってください。" };
    }
    const previous = this.activePlan();
    this.approved = null;
    if (!Number.isInteger(offset) || offset < 0) return { ok: false, reason: "確認する範囲が正しくありません。" };
    const reply = this.getUserMessage().normalize("NFKC").trim();
    const text = reply.replace(/\s/g, "");
    const any = /^(おまかせ|指定なし)(で|です|お願いします|でお願いします|でいいです|で良いです)?[。.!！]*$/.test(text)
      || /^(?:おまかせ[・、,/]?どこでも|どこでも[・、,/]?おまかせ)(?:で(?:す|お願いします|いいです|良いです)|いいです|良いです)?[。.!！]*$/.test(text);
    const englishAny = /^(?:any(?:thing)?|none|(?:I have )?no preferences?(?: for either)?|I don['’]t have (?:a|any) preference)(?:[.!])?$/i.test(reply);
    const englishFields = { cuisine: "(?:cuisine|food|genre)", area: "(?:area|location|neighbou?rhood)" };
    const clauses = reply.replace(/[.!]$/, "").split(/\s*(?:,\s*(?:and\s+)?|\band\b)\s*/i);
    const answers = clauses.map(clause => {
      if (/^anywhere$/i.test(clause)) return "area";
      return Object.keys(englishFields).find(field => {
        const noun = englishFields[field];
        return new RegExp(`^(?:(?:any|no preference (?:for|on)) ${noun}|${noun}\\s*[:=-]\\s*(?:any|no preference))$`, "i").test(clause);
      });
    });
    const unrestricted = field => {
      if (any || englishAny || (answers.every(Boolean) && answers.includes(field))) return true;
      const japanese = field === "cuisine" ? "ジャンル|料理|食事" : "場所|地域|エリア";
      return new RegExp(`(?:${japanese}).{0,12}(?:指定なし|おまかせ|何でも|なんでも|どこでも|問わない|こだわり.{0,3}(?:ない|なし|ありません))`).test(text);
    };
    const resolve = (field, value) => value.trim() ? normalizeShopFilter(value) : (unrestricted(field) ? "" : this.preferences[field]);
    const preferences = { cuisine: resolve("cuisine", cuisine), area: resolve("area", area) };
    const matches = page.listShops({ cuisine: preferences.cuisine ?? "", area: preferences.area ?? "", purpose }).filter(hasAgent);
    this.preferences = preferences;
    if (matches.length >= ASK_PREFERENCES_AT && Object.values(preferences).some(value => value === null)) {
      return { ok: false, count: matches.length, needsPreferences: true,
        missingPreferences: Object.keys(preferences).filter(field => preferences[field] === null),
        reason: "候補が15店以上あります。未指定のジャンル・場所だけをチャットで聞いてください。指定なしでも進められます。" };
    }
    if (!matches.length) return { ok: false, count: 0, reason: "その条件で問い合わせられるエージェントはありません。登録済みの紹介文や店舗サイトから案内できます。" };
    if (offset && (!previous || previous.nextOffset !== offset || previous.cuisine !== preferences.cuisine || previous.area !== preferences.area || previous.purpose !== purpose || previous.query !== query)) {
      return { ok: false, reason: "条件が変わったか、続きがありません。offset=0で件数を確認し直してください。" };
    }
    if (!offset) page.clearCandidates();
    const shops = matches.slice(offset, offset + BATCH_SIZE);
    const nextOffset = offset + shops.length < matches.length ? offset + shops.length : null;
    const plan = { ...preferences, purpose, query, expectedVersion, conditions: state.conditions, shops, count: shops.length,
      totalCount: matches.length, offset, nextOffset, hasMore: nextOffset !== null };
    const controller = new AbortController();
    this.pending = controller;
    try {
      const accepted = await this.review(plan, controller.signal);
      if (controller.signal.aborted || this.getPage().version !== expectedVersion) {
        return { ok: false, reason: "条件が変わりました。確認先を確認し直してください。" };
      }
      if (accepted !== true) return { ok: true, approved: false, count: plan.count, reason: "店への問い合わせは行っていません。希望を確認してください。" };
      this.approved = plan;
      return { ok: true, approved: true, ...this.batchState(), shops, version: expectedVersion };
    } finally {
      if (this.pending === controller) this.pending = null;
    }
  }

  activePlan() {
    return this.approved?.expectedVersion === this.getPage().version ? this.approved : null;
  }

  batchState() {
    const plan = this.activePlan();
    if (!plan) return null;
    const { count, totalCount, offset, nextOffset, hasMore } = plan;
    return { count, totalCount, offset, nextOffset, hasMore, purpose: plan.purpose, query: plan.query };
  }

  canContactNetwork(url) {
    return this.activePlan()?.shops.some(shop => shop.networkUrl === url) || false;
  }

  canContactMcp(ref, source) {
    try {
      const url = new URL(typeof ref === "string" ? ref : ref.url);
      return this.activePlan()?.shops.some(shop => {
        if (source && shop.networkUrl !== source.networkUrl) return false;
        if (shop.mcpUrl) return url.href === shop.mcpUrl;
        if (url.href === new URL("mcp", shop.networkUrl).href) return true;
        if (!source?.endpoints.has(url.href) || url.origin !== new URL(shop.networkUrl).origin || url.username || url.password) return false;
        // Shared deployments serve each storefront under /s/<slug>. Its peer may not claim a sibling's endpoint.
        const tenant = url.pathname.match(/^\/s\/[^/]+(?:\/|$)/)?.[0];
        if (tenant && !new URL(shop.networkUrl).pathname.startsWith(tenant)) return false;
        return !this.getPage().shops.some(other => other.id !== shop.id && other.networkUrl &&
          (other.mcpUrl || new URL("mcp", other.networkUrl).href) === url.href);
      }) || false;
    } catch { return false; }
  }

  decision(info) {
    if (!["network", "mcp"].includes(info.kind)) return "decline";
    return this.activePlan()?.shops.some(shop => new URL(shop.networkUrl).host === info.peerOrigin) ? "allow" : "decline";
  }
}

export function installInquiryPolicy(engine, inquiries) {
  engine.consent.clear();
  engine.onConsent = info => inquiries.decision(info);
  const sources = new WeakMap();
  const resolveRemote = engine.resolveRemote.bind(engine);
  engine.resolveRemote = (url, ...args) => {
    if (!inquiries.canContactNetwork(url)) throw new Error("先に確認先の件数を確認してください。");
    return Promise.resolve(resolveRemote(url, ...args)).then(session => {
      if (session?.manifest && session.network) {
        const endpoints = new Set(session.network.config.tools.flatMap(agent => (agent.tools || [])
          .filter(ref => session.network.classifyTool(ref).kind === "mcp")
          .map(ref => typeof ref === "string" ? ref : ref.url)));
        sources.set(session.manifest, { networkUrl: url, endpoints });
      }
      return session;
    });
  };
  const resolveMcp = engine.resolveMcp.bind(engine);
  engine.resolveMcp = (ref, parentSpan, slyData, manifest) => {
    if (!inquiries.canContactMcp(ref, sources.get(manifest))) throw new Error("確認した確認先に含まれない接続先です。");
    const plan = inquiries.activePlan();
    const introduction = plan?.purpose === "introduction";
    return Promise.resolve(resolveMcp(ref, parentSpan, slyData, manifest)).then(client => {
      const allowed = new Set();
      const check = () => { if (inquiries.activePlan() !== plan) throw new Error("問い合わせ先をもう一度確認してください。"); };
      return {
        url: client.url,
        listTools: async (...params) => {
          check();
          const listed = await client.listTools(...params);
          if (!introduction) return listed;
          const tools = listed.filter(tool => tool.annotations?.readOnlyHint === true || ["get_shop_info", "check_availability", "find_menu_items"].includes(tool.name));
          for (const tool of tools) allowed.add(tool.name);
          return tools;
        },
        callTool: (name, ...params) => {
          check();
          if (introduction && !allowed.has(name)) throw new Error("店舗紹介では読み取り専用の問い合わせだけを利用できます。");
          return client.callTool(name, ...params);
        },
      };
    });
  };
}

export function reviewShopInquiries(plan, signal) {
  return new Promise(resolve => {
    const messages = document.getElementById("ns-msgs");
    const card = document.createElement("div");
    card.className = "ns-msg bot finder-inquiry";
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "確認先の確認");
    const title = document.createElement("p");
    title.className = "finder-inquiry-title";
    const topic = plan.purpose === "introduction" ? "商品・店舗情報" : "空席・メニュー";
    title.textContent = plan.totalCount > plan.count
      ? `候補は${plan.totalCount}店です。${plan.offset ? "続きの" : "まず"}${plan.count}店のAIで${topic}を確認しますか？`
      : `${plan.count}店のAIで${topic}を確認しますか？`;
    const summary = document.createElement("p");
    const c = plan.conditions;
    summary.textContent = plan.purpose === "introduction" ? `${plan.cuisine || "ジャンル指定なし"} / ${plan.area || "場所指定なし"} · ${plan.query}` : `${plan.cuisine || "ジャンル指定なし"} / ${plan.area || "場所指定なし"} · ${c.date} ${c.time} / ${c.partySize}名 / ${COURSE_LABELS[c.course]}`
      + (c.budgetPerPerson ? ` / 1人${c.budgetPerPerson.toLocaleString("ja-JP")}円` : "")
      + (c.avoid.length ? ` / 避けたい食材：${c.avoid.map(allergenLabel).join("、")}` : "");
    const targets = document.createElement("p");
    targets.textContent = plan.shops.map(shop => shop.name).join("、");
    const origins = document.createElement("small");
    origins.textContent = [...new Set(plan.shops.map(shop => new URL(shop.networkUrl).origin))].join("、");
    const buttons = document.createElement("div");
    buttons.className = "finder-inquiry-actions";
    const yes = document.createElement("button");
    yes.type = "button"; yes.textContent = "確認する";
    const no = document.createElement("button");
    no.type = "button"; no.textContent = "条件を変える";
    const finish = accepted => {
      signal.removeEventListener("abort", abort);
      buttons.remove();
      title.textContent = signal.aborted ? "条件が変わりました。確認先を確認し直してください。"
        : accepted ? `${plan.count}店への${topic}の確認を始めます。` : `${topic}の確認は行っていません。希望を変更してください。`;
      document.getElementById("ns-input")?.focus();
      resolve(accepted);
    };
    const abort = () => finish(false);
    yes.addEventListener("click", () => finish(true), { once: true });
    no.addEventListener("click", () => finish(false), { once: true });
    signal.addEventListener("abort", abort, { once: true });
    buttons.append(yes, no);
    card.append(title, summary, targets, origins, buttons);
    messages.append(card);
    messages.scrollTop = messages.scrollHeight;
    if (signal.aborted) finish(false);
  });
}
