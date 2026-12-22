import { shops } from "./shop-registry.js";
import { ON_DEVICE_IO } from "./device-text.js";
import { localText } from "./local-model.js";
import { openingHoursSpecification } from "./schema-org.js";
import { answerSavedQuestion } from "../offline/nano-answer.js";

const byId = id => document.getElementById(id);
const panel = byId("device-guide");
const online = byId("guide-online");
const device = byId("guide-device");
const prepare = byId("device-prepare");
const status = byId("device-status");
const form = byId("device-form");
const field = byId("device-question");
const answer = byId("device-answer");

async function directory(signal) {
  const ids = document.body.dataset.townShops;
  const selected = ids && new Set(JSON.parse(ids));
  // Read only the published directory on entering this mode. No request ever
  // carries the question, the online conversation, credentials or booking data.
  const facts = await fetch("./shop-public-facts.json", {
    credentials: "omit", signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
  }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  return shops.filter(shop => !selected || selected.has(shop.id)).map(shop => {
    const fact = facts[shop.id];
    const hours = fact?.sourcePageUrl === shop.pageUrl ? fact.hours : null;
    const { weekly, exceptions } = openingHoursSpecification(hours);
    return { id: shop.id, name: shop.name, category: shop.cuisine, address: shop.address,
      description: shop.description, regular: typeof hours === "string" ? hours : hours?.regular || "", weekly, exceptions };
  });
}

if (panel && online && device) {
  let current;
  let entries;
  const unavailable = "このブラウザでは端末AIを利用できません。通常のAIや店舗一覧をご利用ください。";
  async function select(local) {
    current?.abort();
    panel.hidden = !local;
    device.setAttribute("aria-pressed", String(local));
    online.setAttribute("aria-pressed", String(!local));
    document.getElementById("assistant").classList.toggle("use-device", local);
    if (!local) return;
    const { signal } = current = new AbortController();
    status.textContent = "端末AIを確認しています…";
    form.hidden = prepare.hidden = true;
    form.querySelector("button").disabled = prepare.disabled = false;
    answer.textContent = "";
    const model = globalThis.LanguageModel;
    const state = model?.create && await model.availability?.(ON_DEVICE_IO).catch(() => "unavailable");
    if (signal.aborted) return;
    if (state === "available") {
      entries = directory(signal);
      form.hidden = false;
      status.textContent = "端末内で回答します。";
      field.focus();
    } else if (state === "downloadable" || state === "downloading") {
      status.textContent = "初回はモデルのダウンロードが必要です。Wi-Fiでの準備をおすすめします。";
      prepare.hidden = false;
    } else status.textContent = unavailable;
  }
  online.addEventListener("click", () => select(false));
  device.addEventListener("click", () => select(true));
  window.addEventListener("pagehide", () => current?.abort());
  window.addEventListener("pageshow", event => { if (event.persisted && !panel.hidden) select(true); });
  prepare.addEventListener("click", async () => {
    const { signal } = current;
    prepare.disabled = true;
    status.textContent = "端末AIを準備しています…";
    try {
      const session = await globalThis.LanguageModel.create({ ...ON_DEVICE_IO, signal });
      session.destroy();
      if (!signal.aborted) await select(true);
    } catch {
      if (!signal.aborted) { status.textContent = "準備できませんでした。もう一度お試しください。"; prepare.disabled = false; }
    }
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("button");
    const question = field.value.trim();
    if (!question || button.disabled) return;
    button.disabled = true;
    const { signal } = current;
    const timeout = AbortSignal.any([signal, AbortSignal.timeout(90000)]);
    answer.textContent = "端末内で調べています…";
    try {
      const result = await answerSavedQuestion({ question, shops: await entries,
        generate: (prompt, schema, language) => localText(prompt, schema, language, timeout) });
      if (!signal.aborted) answer.textContent = result.text;
    } catch {
      if (!signal.aborted) answer.textContent = "端末内で回答できませんでした。質問を短くするか、店舗一覧でお確かめください。";
    } finally { if (!signal.aborted) button.disabled = false; }
  });
}
