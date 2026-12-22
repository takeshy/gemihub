// The runtime's mounted diagnostics and its active turn have different needs:
// the turn consumes transient tool results and text, diagnostics keep metadata.
export const MAX_TRACE_EVENTS = 256;
const metadata = ["id", "parent", "kind", "phase", "status", "seq", "t", "wall", "startedAt",
  "durationMs", "isTopFrontMan", "source", "agent", "network", "origin", "peerOrigin", "tool", "toolKind",
  "mock", "model", "respModel", "verifiedReal", "brand", "method", "routerHost", "keySource", "httpStatus", "routeKind"];

function summary(value) {
  const display = Object.fromEntries(metadata.filter(key => Object.hasOwn(value, key) &&
    ["number", "boolean", "string"].includes(typeof value[key])).map(key => [key, value[key]]));
  if (typeof value.url === "string") {
    const url = URL.parse(value.url, globalThis.location?.origin);
    if (url && ["http:", "https:"].includes(url.protocol)) display.url = url.origin + url.pathname;
  }
  if (typeof value.error === "string") {
    // Provider errors can echo the entire request after the status code.
    const status = value.error.match(/^(?:(?:LLM HTTP|REST|HTTP) [1-5]\d{2})\b/i);
    display.error = status?.[0] || (["Failed to fetch", "Firebase inference failed", "Request timed out", "Request failed"].includes(value.error)
      ? value.error : "Request failed");
  }
  return display;
}

export function installDiagnostics(engine) {
  const trace = engine.trace;
  if (typeof trace._emit !== "function") return;
  const live = new EventTarget();
  const record = trace._emit.bind(trace);
  trace.events = trace.events.slice(-MAX_TRACE_EVENTS).map(summary);
  function retainSpan(id) {
    const span = trace.spans.get(id);
    if (!span) return;
    if (span.status !== "running") { trace.spans.delete(id); return; }
    const active = summary(span);
    // These engine-generated IDs correlate the start and end of a live tool call.
    if (typeof span.callId === "string") active.callId = span.callId;
    if (typeof span.invocation === "string") active.invocation = span.invocation;
    trace.spans.set(id, active);
  }
  for (const id of [...trace.spans.keys()]) retainSpan(id);
  trace._emit = event => {
    retainSpan(event.id);
    if (trace.events.length >= MAX_TRACE_EVENTS) trace.events.shift();
    const diagnostic = summary(event);
    record(diagnostic);
    live.dispatchEvent(new CustomEvent("event", { detail: { ...event, seq: diagnostic.seq, t: diagnostic.t, wall: diagnostic.wall } }));
  };
  // mountApp already holds the diagnostic bus. Only the engine's turn stream
  // subscribes here. Existing SDK and sandbox emitters keep using the same spans.
  engine.trace = Object.assign(Object.create(trace), {
    addEventListener: live.addEventListener.bind(live),
    removeEventListener: live.removeEventListener.bind(live),
  });
}
