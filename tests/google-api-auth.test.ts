import test from "node:test";
import assert from "node:assert/strict";
import type { GoogleGenAI } from "@google/genai";
import { generateImageData, setVertexClient, vertexStatus, providerReady, requireText } from "../server/llm.ts";

test("Google AI can use the service Gemini key without ADC project settings, while status never returns credentials", async t => {
  const names = ["GOOGLE_CLOUD_PROJECT", "GEMINI_API_KEY", "GEMINI_MODEL", "GEMINI_IMAGE_MODEL", "VERTEX_MODEL", "GOOGLE_AI_AUTH"];
  const before = Object.fromEntries(names.map(name => [name, process.env[name]]));
  t.after(() => { for (const name of names) { if (before[name] === undefined) delete process.env[name]; else process.env[name] = before[name]; } });
  for (const name of names) delete process.env[name];
  process.env.GEMINI_API_KEY = "service-key-not-for-browser";
  assert.equal(providerReady("vertex"), true); assert.equal(vertexStatus().model, "gemini-helium");
  assert.equal(vertexStatus().apiKey, true); assert.ok(!JSON.stringify(vertexStatus()).includes(process.env.GEMINI_API_KEY));
  assert.equal(await requireText("not configured"), "vertex");
  const calls: string[] = [];
  setVertexClient({ models: { async generateContent({ model }: { model: string }) {
    calls.push(model);
    return { candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/jpeg", data: "AA==" } }] } }] };
  } } } as unknown as Pick<GoogleGenAI, "models">);
  t.after(() => setVertexClient(undefined));
  const input = { prompt: "A blue circle", aspectRatio: "1:1" };
  assert.equal((await generateImageData(input))?.model, "gemini-nano-banana-3");
  process.env.GEMINI_IMAGE_MODEL = "image-override";
  assert.equal((await generateImageData(input))?.model, "image-override");
  process.env.GOOGLE_AI_AUTH = "vertex";
  assert.equal(providerReady("vertex"), false);
  await assert.rejects(generateImageData(input), { status: 503 });
  assert.deepEqual(calls, ["gemini-nano-banana-3", "image-override"]);
  await assert.rejects(requireText("not configured"), /not configured/);
  process.env.GOOGLE_CLOUD_PROJECT = "configured-project"; process.env.VERTEX_MODEL = "configured-model";
  assert.equal(providerReady("vertex"), true); assert.equal(vertexStatus().apiKey, false);
  assert.equal(vertexStatus().model, "configured-model");
});
