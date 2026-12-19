import { LiveServerMessage, type LiveConnectParameters, type Session } from "@google/genai";
import type { RealtimeClientEvent, RealtimeServerEvent } from "openai/resources/realtime/realtime";
import { WebSocket } from "ws";

export type VoiceSession = Pick<Session, "sendClientContent" | "sendRealtimeInput" | "sendToolResponse" | "close">;

// The browser sends PCM16 at 16 kHz. Realtime expects 24 kHz. Interpolate across frame boundaries.
function microphoneConverter() {
  let previous: number | undefined;
  let phase = 0;
  return (data: string) => {
    const input = Buffer.from(data, "base64");
    const output = Buffer.alloc(input.length * 1.5 + 2);
    let offset = 0;
    for (let i = 0; i + 1 < input.length; i += 2) {
      const sample = input.readInt16LE(i);
      previous ??= sample;
      while (phase < 3) {
        output.writeInt16LE(Math.round(previous + (sample - previous) * phase / 3), offset);
        offset += 2;
        phase += 2;
      }
      phase -= 3;
      previous = sample;
    }
    return output.subarray(0, offset).toString("base64");
  };
}

// Tool descriptions and argument names are user-facing text. Only the schema types change case.
function toolSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(toolSchema);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, child]) =>
    [key, key === "type" && typeof child === "string" ? child.toLowerCase() : toolSchema(child)]));
}

export function connectRealtime({model, config, callbacks}: LiveConnectParameters, phone: boolean,
  socket = new WebSocket("wss://api.openai.com/v1/realtime?model=" + encodeURIComponent(model), {
    headers: { Authorization: "Bearer " + process.env.OPENAI_API_KEY }, handshakeTimeout: 10000,
  })): Promise<VoiceSession> {
  const format = phone ? { type: "audio/pcmu" as const } : { type: "audio/pcm" as const, rate: 24000 as const };
  const convert = phone ? (data: string) => data : microphoneConverter();
  const tools = (config?.tools || []).flatMap(group => "functionDeclarations" in group ? group.functionDeclarations || [] : []);
  const send = (event: RealtimeClientEvent) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(event));
  };
  const emit = (message: Partial<LiveServerMessage>) => callbacks.onmessage(Object.assign(new LiveServerMessage(), message));
  const content = (serverContent: LiveServerMessage["serverContent"]) => emit({serverContent});

  return new Promise((resolve, reject) => {
    let ready = false, closed = false, speaking = false, responding = false, requested = false;
    let playback: { id: string; start: number; duration: number; index: number } | undefined;
    const pending = new Set<string>();
    const completedResponses = new Set<string>();
    const dispatched = new Set<string>();
    const transcribing = new Set<string>();
    let turnTimer: NodeJS.Timeout | undefined;
    const timeout = setTimeout(() => fail(), 15000);
    const close = () => {
      closed = true;
      clearTimeout(timeout);
      clearTimeout(turnTimer);
      socket.close();
    };
    function fail() {
      if (closed) return;
      close();
      // Never forward upstream error bodies, credentials or caller audio to clients or call logs.
      if (!ready) reject(new Error("OpenAI Realtime connection failed"));
      else {
        callbacks.onerror?.(new Event("error") as ErrorEvent);
        callbacks.onclose?.(new CloseEvent("close"));
      }
    }
    function finishTurn() {
      clearTimeout(turnTimer);
      turnTimer = undefined;
      transcribing.clear();
      content({turnComplete: true});
    }
    function respond() {
      if (!requested || responding || speaking || pending.size) return;
      responding = true;
      requested = false;
      send({type: "response.create"});
    }
    const session: VoiceSession = {
      close,
      sendClientContent({ turns, turnComplete }) {
        for (const turn of Array.isArray(turns) ? turns : [turns]) {
          const text = typeof turn === "string" ? turn : turn && "parts" in turn ? turn.parts?.map(part => part.text).join("\n") : undefined;
          if (text) send({type: "conversation.item.create", item: {type: "message", role: "user", content: [{type: "input_text", text}]}});
        }
        if (turnComplete) { requested = true; respond(); }
      },
      sendRealtimeInput({ audio }) {
        if (audio?.data) send({type: "input_audio_buffer.append", audio: convert(audio.data)});
      },
      sendToolResponse({functionResponses}) {
        for (const result of Array.isArray(functionResponses) ? functionResponses : [functionResponses]) {
          if (!result.id || !pending.delete(result.id)) continue;
          send({type: "conversation.item.create", item: {type: "function_call_output", call_id: result.id, output: JSON.stringify(result.response || {})}});
          requested = true;
        }
        respond();
      },
    };
    socket.on("error", fail);
    socket.on("close", () => {
      if (closed) return;
      if (!ready) return fail();
      close();
      callbacks.onclose?.(new CloseEvent("close"));
    });
    socket.on("open", () => send({type: "session.update", session: {
      type: "realtime", instructions: String(config?.systemInstruction || ""),
      output_modalities: ["audio"],
      audio: {
        input: {format, transcription: {model: "gpt-4o-mini-transcribe"},
          turn_detection: {type: "server_vad", create_response: false, interrupt_response: true}},
        output: {format, voice: "marin"},
      },
      tools: tools.map(tool => ({type: "function", name: tool.name, description: tool.description, parameters: toolSchema(tool.parameters)})),
    }}));
    socket.on("message", raw => {
      if (closed) return;
      try {
        const event: RealtimeServerEvent = JSON.parse(raw.toString());
        switch (event.type) {
          case "session.updated":
            clearTimeout(timeout);
            ready = true;
            resolve(session);
            break;
          case "input_audio_buffer.speech_started": {
            speaking = true;
            if (turnTimer) finishTurn();
            if (playback) {
              const elapsed = Math.max(0, Date.now() - playback.start);
              if (elapsed < playback.duration) send({type: "conversation.item.truncate", item_id: playback.id,
                content_index: playback.index, audio_end_ms: elapsed});
              playback = undefined;
            }
            content({interrupted: true});
            break;
          }
          case "input_audio_buffer.committed":
            speaking = false;
            transcribing.add(event.item_id);
            requested = true;
            respond();
            break;
          case "conversation.item.input_audio_transcription.completed":
          case "conversation.item.input_audio_transcription.failed":
            if (transcribing.delete(event.item_id)) {
              const text = "transcript" in event ? event.transcript : "";
              if (text) content({inputTranscription: {text}});
              if (turnTimer && !transcribing.size) finishTurn();
            }
            break;
          case "response.output_audio.delta":
            if (speaking) break;
            if (!playback || playback.id !== event.item_id) playback = {id: event.item_id, start: Date.now(), duration: 0, index: event.content_index};
            playback.duration += Buffer.byteLength(event.delta, "base64") / (phone ? 8 : 48);
            content({modelTurn: {parts: [{inlineData: {data: event.delta, mimeType: phone ? "audio/pcmu" : "audio/pcm;rate=24000"}}]}});
            break;
          case "response.output_audio_transcript.delta":
            if (!speaking) content({outputTranscription: {text: event.delta}});
            break;
          case "response.done": {
            if (event.response.id) {
              if (completedResponses.has(event.response.id)) break;
              completedResponses.add(event.response.id);
            }
            responding = false;
            if (event.response.status === "cancelled") { finishTurn(); respond(); break; }
            if (event.response.status !== "completed") return fail();
            // Dispatch only complete calls, once, in a single batch so finish_call runs last.
            const functionCalls = (event.response.output || []).flatMap(item => {
              if (item.type !== "function_call" || !item.call_id || dispatched.has(item.call_id)) return [];
              if (item.status && item.status !== "completed") return [];
              const args = JSON.parse(item.arguments);
              if (!args || Array.isArray(args) || typeof args !== "object") throw new Error("Invalid arguments");
              dispatched.add(item.call_id);
              pending.add(item.call_id);
              return [{id: item.call_id, name: item.name, args}];
            });
            if (functionCalls.length) emit({toolCall: {functionCalls}});
            else if (transcribing.size) turnTimer = setTimeout(finishTurn, 2000);
            else finishTurn();
            respond();
            break;
          }
          case "error": fail(); break;
        }
      } catch { fail(); }
    });
  });
}
