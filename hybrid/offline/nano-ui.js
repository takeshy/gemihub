import { answerSavedQuestion } from "./nano-answer.js";
import { ON_DEVICE_IO } from "../hybrid/device-text.js";

export async function bindSavedNano(shops) {
  const form = document.getElementById("saved-qa");
  if (!window.LanguageModel?.availability || navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
  try {
    if (await window.LanguageModel.availability(ON_DEVICE_IO) !== "available") return;
  } catch { return; }
  form.hidden = false;
  document.getElementById("saved-search").hidden = true;
  const status = form.querySelector("output");
  const field = form.querySelector("input");
  const submit = form.querySelector("button");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const draft = field.value;
    const question = draft.trim();
    if (submit.disabled || !question) return;
    submit.disabled = true;
    const message = form.querySelector(".ns-msg.user");
    message.hidden = false;
    message.textContent = question;
    status.textContent = "Checking saved shop details…";
    const frame = document.createElement("iframe");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90000);
    const abort = new Promise((_, reject) => controller.signal.addEventListener("abort", () => reject(new Error("Timeout")), { once: true }));
    const onExit = () => controller.abort();
    window.addEventListener("pagehide", onExit, { once: true });
    try {
      if (await Promise.race([window.LanguageModel.availability(ON_DEVICE_IO), abort]) !== "available") {
        status.textContent = "Gemini Nano isn’t ready on this device. Search the saved shops below, or set up Nano in the online guide.";
        return;
      }
      // The viewer itself still needs user-initiated update and shop links. Only the
      // inference document denies all connections, including SDK background traffic.
      frame.hidden = true;
      const nonce = crypto.randomUUID();
      const ready = new Promise(resolve => frame.addEventListener("load", resolve, { once: true }));
      frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'nonce-${nonce}'"><script nonce="${nonce}">${SAVED_NANO_SCRIPT.replace(/<\/script/gi, "<\\/script")}<\/script>`;
      form.append(frame);
      await Promise.race([ready, abort]);
      const generate = (prompt, schema, language) => frame.contentWindow.generateSavedText(prompt, schema, language, controller.signal);
      const result = await Promise.race([answerSavedQuestion({ question, shops, generate }), abort]);
      if (field.value === draft) field.value = "";
      status.textContent = (result.usedNano ? "On-device · Gemini Nano · Saved guide\n" : "") + result.text;
    } catch {
      status.textContent = "Couldn’t answer on this device. You can still search your saved shops.";
    } finally {
      clearTimeout(timeout);
      window.removeEventListener("pagehide", onExit);
      frame.remove();
      submit.disabled = false;
    }
  });
}
