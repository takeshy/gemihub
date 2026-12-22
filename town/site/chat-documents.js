const normalize = value => value.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
const pdfFile = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.pdf$/;
const pdfBase = new URL("./chat-document-files/", import.meta.url);
function terms(query) {
  const words = normalize(query).match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+|[a-z0-9]+/gu) || [];
  return [...new Set(words.flatMap(word => /^[a-z0-9]+$/.test(word) || word.length < 2 ? [word] : Array.from({ length: word.length - 1 }, (_, i) => word.slice(i, i + 2))))].slice(0, 200);
}

export function documentPdfUrl(document) {
  const filename = document.id + ".pdf";
  return document.hasPdf === true && pdfFile.test(filename) ? new URL(filename, pdfBase).href : undefined;
}

function pdfLink(document) {
  const pdfUrl = documentPdfUrl(document);
  return pdfUrl ? { pdfUrl } : {};
}

function validateQuery(query, limit) {
  if (typeof query !== "string" || !query.trim() || query.length > 500 || !Number.isInteger(limit) || limit < 1 || limit > 8) throw new Error("調べたい内容を500文字以内で指定してください。");
}

export function searchDocuments(documents, query, limit = 5, skipChars = 0) {
  validateQuery(query, limit);
  const keywords = terms(query);
  const exact = normalize(query);
  const matches = [];
  for (const document of documents) {
    const title = normalize(document.name);
    for (let start = 0, part = 1; start < document.text.length; start += 1200, part++) {
      if (start + 1500 <= skipChars) continue;
      const content = document.text.slice(Math.max(skipChars, start), start + 1500);
      const haystack = normalize(content);
      const score = keywords.reduce((sum, word) => sum + (title.includes(word) ? 3 : 0) + (haystack.includes(word) ? 1 : 0), 0) + (haystack.includes(exact) ? 10 : 0);
      if (score) {
        matches.push({ score, sourceId: document.id, source: document.name, updatedAt: document.updatedAt, part, text: content, ...pdfLink(document) });
      }
    }
  }
  matches.sort((a, b) => b.score - a.score || a.source.localeCompare(b.source) || a.part - b.part);
  return { results: matches.slice(0, limit).map(({ score, ...match }) => match), hasMore: matches.length > limit, documentCount: documents.length };
}

export function mountDocumentPreview(messages) {
  messages.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest(".ns-msg.bot a[href]");
    if (!link) return;
    const url = new URL(link.href);
    if (url.origin !== pdfBase.origin || !url.pathname.startsWith(pdfBase.pathname) || !pdfFile.test(url.pathname.slice(pdfBase.pathname.length)) || url.search || url.hash) return;
    event.preventDefault();

    const dialog = document.createElement("dialog");
    dialog.className = "document-pdf-preview";
    dialog.setAttribute("aria-labelledby", "document-pdf-title");
    const toolbar = document.createElement("div");
    const title = document.createElement("h2");
    title.id = "document-pdf-title";
    title.textContent = "Local guide (PDF)";
    const newTab = document.createElement("a");
    newTab.href = url.href;
    newTab.target = "_blank";
    newTab.rel = "noopener noreferrer";
    newTab.textContent = "Open in a new tab";
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";
    close.addEventListener("click", () => dialog.close());
    const frame = document.createElement("iframe");
    frame.title = title.textContent;
    frame.src = url.href;
    toolbar.append(title, newTab, close);
    dialog.append(toolbar, frame);
    dialog.addEventListener("close", () => { dialog.remove(); link.focus(); }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    close.focus();
  });
}

export async function loadChatDocuments(options) {
  try { return await loadDocuments(options); }
  catch { return null; }
}

async function loadDocuments({ fetch: fetchImpl = globalThis.fetch, signal } = {}) {
  const response = await fetchImpl(new URL("./chat-documents.json", import.meta.url), { cache: "no-cache", signal });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error("Cannot read published documents");
  const data = await response.json();
  if (data.version !== 1 || !Array.isArray(data.documents) || data.documents.length > 50 || data.documents.some(doc => typeof doc.id !== "string" || typeof doc.name !== "string" || typeof doc.text !== "string" || doc.text.length > 100000)) throw new Error("Invalid published documents");
  return data.documents;
}

// Keep a small notice in the first cloud request. Larger collections supply a catalog
// so the existing function-calling step can select candidates without another model call.
export async function documentContext(options) {
  return publishedDocumentContext(await loadDocuments(options));
}

function publishedDocumentContext(documents) {
  if (!documents.length) return null;
  const [only] = documents;
  if (documents.length === 1 && only.text.length <= 2400) {
    return { publishedNotice: { source: only.name, ...(only.updatedAt && { updatedAt: only.updatedAt }), text: only.text, ...pdfLink(only) } };
  }
  // The catalog also travels in an action receipt (65,536 serialized characters).
  const catalog = documents.map(({ id, name, text }) => {
    const item = { id, name, excerpt: text.slice(0, 600) };
    if (JSON.stringify(item).length > 1250) {
      item.name = name.slice(0, 120);
      while (item.excerpt.length && JSON.stringify(item).length > 1250)
        item.excerpt = item.excerpt.slice(0, Math.floor(item.excerpt.length / 2));
    }
    return item;
  });
  return { catalog };
}

function selectedDocumentResults(selected, query, limit, documentCount) {
  const results = selected.slice(0, limit).map(doc => {
    const text = doc.text.slice(0, 4000);
    const result = { sourceId: doc.id, source: doc.name, updatedAt: doc.updatedAt, text, ...pdfLink(doc), totalChars: doc.text.length };
    if (text.length < doc.text.length) {
      result.truncated = true;
      result.additional = searchDocuments([doc], query, 3, text.length).results.map(hit => ({
        part: hit.part, start: Math.max(text.length, (hit.part - 1) * 1200), text: hit.text,
      }));
    }
    return result;
  });
  const omittedDocumentIds = selected.slice(limit).map(doc => doc.id);
  const response = { ok: true, results, hasMore: omittedDocumentIds.length > 0, documentCount,
    ...(omittedDocumentIds.length && { omittedDocumentIds }) };

  // ActionRegistry clones the complete result through JSON with a 65,536-character cap.
  // Keep every source and excerpt offset, even when escaping makes its text larger in JSON.
  const excerpts = results.flatMap(source => [source, ...(source.additional || [])].map(excerpt => ({ source, excerpt })));
  let excess = JSON.stringify(response).length - 65536;
  while (excess > 0) {
    const { source, excerpt } = excerpts.reduce((largest, item) => item.excerpt.text.length > largest.excerpt.text.length ? item : largest);
    if (!excerpt.text.length) throw new Error("Document metadata exceeds the action limit");
    excerpt.text = excerpt.text.slice(0, -Math.min(excess, Math.ceil(excerpt.text.length / 2)));
    source.truncated = true;
    excess = JSON.stringify(response).length - 65536;
  }
  return response;
}

export async function searchChatDocuments(args, options) {
  try {
    const documents = await loadDocuments(options);
    if (args.documentIds !== undefined && (!Array.isArray(args.documentIds) || args.documentIds.length > 8)) throw new Error("Invalid selection");
    if (args.documentIds?.length) {
      validateQuery(args.query, args.limit ?? 5);
      const ids = args.documentIds;
      if (new Set(ids).size !== ids.length) throw new Error("Invalid selection");
      const selected = ids.map(id => documents.find(doc => doc.id === id));
      if (selected.some(doc => !doc)) throw new Error("Document no longer published");
      return selectedDocumentResults(selected, args.query, args.limit ?? 5, documents.length);
    }
    const matches = searchDocuments(documents, args.query, args.limit);
    if (matches.results.length || !documents.length) return { ok: true, ...matches };
    // A query such as "events" need not occur in a workshop announcement.
    // Return published evidence even if the initial prefetch failed or was skipped.
    return { ok: true, documentCount: documents.length, ...publishedDocumentContext(documents) };
  } catch { return { ok: false, reason: "資料を検索できませんでした。少し待ってからお試しください。" }; }
}
