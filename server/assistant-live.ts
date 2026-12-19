import { tr } from "../shared/i18n.ts";
import type { IncomingMessage, Server } from "node:http";
import { voiceRoute, type VoiceConnector, type VoiceRoute } from "./voice.ts";
import { currentProvider, type AiProvider } from "./llm.ts";
import type { VoiceSession } from "./openai-realtime.ts";
import { Modality, Type, type FunctionResponse } from "@google/genai";
import { WebSocketServer, WebSocket } from "ws";
import { z } from "zod";
import { localeForRequest, requestLocale } from "./i18n.ts";
import { origin } from "./auth.ts";
import { conversationInstruction, conversationTool, draftText, type ShopData, type Source } from "./assistant.ts";

// Voice for the same shop assistant through the selected provider. The browser streams
// 16 kHz PCM through this server; the model answers in short speech. Live has the same two tools as text
// chat: `investigate` (the read-only research layer) and `draft_request`. Drafts are shown on screen
// and only on-screen approval applies them: spoken agreement is never approval.

export type LiveConnector = VoiceConnector;
export type LiveAccess = { data: ShopData; close?: () => void };
export const liveConfigured = (provider: AiProvider = "vertex") => !!voiceRoute(provider);

const clientMessage = z.discriminatedUnion("type", [
  z.object({ type: z.literal("audio"), data: z.string().max(50000).regex(/^[A-Za-z0-9+/]+=*$/) }).strict(),
  z.object({ type: z.literal("context"), messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) })).max(6) }).strict(),
]);

/**
 * Accepts WebSocket upgrades on /api/shops/:id/assistant/live. `authorize` checks the session and
 * shop (and charges a judge's quota once per conversation) and returns the shop's documents.
 */
export function attachAssistantLive(server: Server, authorize: (req: IncomingMessage, shopId: string) => Promise<LiveAccess | undefined>, connector?: LiveConnector, fallback?: (req: IncomingMessage, socket: import("node:stream").Duplex, head: Buffer) => boolean) {
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 65536 });
  server.on("upgrade", (req, socket, head) => {
    void (async () => {
      const url = new URL(req.url || "/", origin());
      const match = url.pathname.match(/^\/api\/shops\/([^/]+)\/assistant\/live$/);
      if (!match) { fallback?.(req, socket, head); return; }
      const route = req.headers.origin === origin() && req.headers.host === new URL(origin()).host
        ? voiceRoute(await currentProvider()) : undefined;
      const access = route
        ? await authorize(req, match[1]).catch(() => undefined) : undefined;
      if (!access || !route) {
        socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
        socket.destroy();
        return;
      }
      sockets.handleUpgrade(req, socket, head, ws => {
        void requestLocale.run(localeForRequest(req), () => converse(ws, access, route)).catch(() => ws.close(1011, tr("音声会話に接続できませんでした")));
      });
    })().catch(() => socket.destroy());
  });

  async function converse(ws: WebSocket, access: LiveAccess, route: VoiceRoute) {
    let live: VoiceSession | undefined;
    let stopped = false;
    let heard = "", spoken = "";
    let frames = 0, windowStart = Date.now();
    const send = (value: unknown) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(value)); };
    const limit = setTimeout(() => ws.close(1000, tr("15分たったため音声会話を終了しました")), 15 * 60000);
    limit.unref();
    ws.on("close", () => { stopped = true; clearTimeout(limit); live?.close(); access.close?.(); });
    ws.on("message", raw => {
      try {
        if (Date.now() - windowStart > 1000) { frames = 0; windowStart = Date.now(); }
        if (++frames > 80) throw new Error("rate");
        const input = clientMessage.parse(JSON.parse(raw.toString()));
        if (input.type === "context") {
          live?.sendClientContent({ turns: [{ role: "user", parts: [{ text: tr("これまでの文字のやりとりです。参考にして、これからの音声の質問に答えてください。\n{0}", JSON.stringify(input.messages)) }] }], turnComplete: false });
          return;
        }
        live?.sendRealtimeInput({ audio: { data: input.data, mimeType: "audio/pcm;rate=16000" } });
      } catch { ws.close(1008, tr("入力を確認してください")); }
    });
    live = await (connector || route.connect)({
      model: route.model,
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        contextWindowCompression: { triggerTokens: "24000", slidingWindow: { targetTokens: "12000" } },
        systemInstruction: conversationInstruction(true),
        tools: [{ functionDeclarations: [
          { name: "investigate", description: tr("お店のシステム・設定・経緯・実データについての事実を調査担当に調べてもらう。事実の質問には必ずこれを使う。"), parameters: { type: Type.OBJECT, properties: {
            question: { type: Type.STRING, description: tr("調べたいこと。会話の文脈を補って一文で") },
            usage: { type: Type.BOOLEAN, description: tr("使い方・機能・仕組み・ルール（どう操作するか、何ができるか）の質問なら true。お店の設定値・経緯・実データだけの質問なら false") },
            records: { type: Type.ARRAY, items: { type: Type.STRING, enum: ["bookings", "customers", "inquiries"] }, description: tr("答えるのに必要な実データ。bookings は予約台帳、customers はお客様ごとの来店回数・最終来店日・合計金額、inquiries はお問い合わせ。不要なら省略") },
            paypal: { type: Type.BOOLEAN, description: tr("PayPalの決済・返金・取引の状態や金額（返金が完了したか、止まっている返金、期間の返金合計など）を調べるなら true。PayPalの記録を読み取り専用で確認する") },
            logs: { type: Type.BOOLEAN, description: tr("日別の訪問数やアクセス状況・ブログやお知らせのPVとユニークブラウザ数・エラー・PayPal処理の失敗や経過・お客様の行動履歴を調べるなら true。決済の最新状態も必要なら paypal も true") },
          }, required: ["question"] } },
          { name: "draft_request", description: tr("設定の変更や新しいページの作成を頼まれたとき、依頼文の下書きを画面に出す。反映はしない。"), parameters: { type: Type.OBJECT, properties: {
            change: { type: Type.STRING, description: tr("頼まれた変更の内容。時期や対象を具体的に") },
            constraints: { type: Type.ARRAY, items: { type: Type.STRING }, description: tr("この依頼に特有の注意点（任意）") },
          }, required: ["change"] } },
        ] }],
      },
      callbacks: {
        onmessage: message => {
          if (stopped) return;
          const content = message.serverContent;
          if (content?.inputTranscription?.text) { heard += content.inputTranscription.text; send({ type: "heard", text: content.inputTranscription.text }); }
          if (content?.outputTranscription?.text) { spoken += content.outputTranscription.text; send({ type: "spoken", text: content.outputTranscription.text }); }
          if (content?.interrupted) send({ type: "interrupted" });
          for (const part of content?.modelTurn?.parts || []) if (part.inlineData?.data) send({ type: "audio", data: part.inlineData.data, mimeType: part.inlineData.mimeType });
          if (content?.turnComplete) {
            if (heard.trim() || spoken.trim()) send({ type: "turn", question: heard.trim(), answer: spoken.trim() });
            heard = ""; spoken = "";
          }
          const calls = message.toolCall?.functionCalls || [];
          if (!calls.length) return;
          // Research may take several seconds; the model has already said a short acknowledgement.
          void Promise.all(calls.map(async (call): Promise<FunctionResponse> => {
            try {
              const response = await conversationTool(call.name, call.args, access.data,
                draft => send({ type: "draft", draft, text: draftText(draft) }),
                (sources: Source[]) => send({ type: "sources", sources }));
              return { id: call.id, name: call.name, response };
            } catch (error) {
              return { id: call.id, name: call.name, response: { error: error instanceof Error ? error.message : tr("処理できませんでした") } };
            }
          })).then(functionResponses => { if (!stopped) live?.sendToolResponse({ functionResponses }); });
        },
        onerror: () => send({ type: "error", message: tr("音声接続が中断しました。文字入力をご利用ください。") }),
        onclose: () => { live = undefined; if (!stopped) ws.close(1000, tr("音声会話を終了しました")); },
      },
    });
    if (stopped) { live.close(); return; }
    send({ type: "ready" });
  }
}
