import type { LiveConnectParameters } from "@google/genai";
import { openAiStatus, vertexStatus, type AiProvider } from "./llm.ts";
import { connectRealtime, type VoiceSession } from "./openai-realtime.ts";
import { vertexClient } from "./vertex.ts";

export type VoiceConnector = (parameters: LiveConnectParameters) => Promise<VoiceSession>;
export type VoiceRoute = { model: string; connect: VoiceConnector; mulaw: boolean };

// Choose once per connection. Never send a caller's audio to a fallback provider.
export function voiceRoute(provider: AiProvider, phone = false): VoiceRoute | undefined {
  if (provider === "openai") {
    const {liveModel: model, key} = openAiStatus();
    if (!model || !key) return;
    return {model, mulaw: phone, connect: parameters => connectRealtime(parameters, phone)};
  }
  const status = vertexStatus();
  const model = phone ? status.phoneModel : status.liveModel;
  if (!model || !status.project) return;
  const location = (phone && process.env.PHONE_LIVE_LOCATION) || process.env.VERTEX_LIVE_LOCATION || "us-central1";
  return {model, mulaw: false, connect: parameters => vertexClient(location).live.connect(parameters)};
}
