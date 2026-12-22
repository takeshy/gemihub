import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import type { GoogleGenAI } from "@google/genai";
import { liveConfigured } from "../server/assistant-live.ts";
import { generateImageData, generateJson, providerReady, setVertexClient, vertexStatus } from "../server/llm.ts";
import { phoneLiveConfigured } from "../server/phone-reception.ts";
import { vertexProject } from "../server/vertex.ts";

function configure(t: TestContext) {
  const env = process.env;
  process.env = { ...env, GOOGLE_CLOUD_PROJECT: "storage", VERTEX_PROJECT: "ai",
    VERTEX_MODEL: "chat", VERTEX_DESIGN_MODEL: "design", VERTEX_REVIEW_MODEL: "review",
    VERTEX_LIVE_MODEL: "live", GEMINI_IMAGE_MODEL: "" };
  t.after(() => { process.env = env; });
}

test("Vertex project overrides only AI and falls back to the app project", t => {
  configure(t);
  assert.equal(vertexProject(), "ai");
  assert.equal(process.env.GOOGLE_CLOUD_PROJECT, "storage");
  process.env.VERTEX_PROJECT = "";
  assert.equal(vertexProject(), "storage");
  delete process.env.GOOGLE_CLOUD_PROJECT;
  for (const ready of [false, true]) {
    if (ready) process.env.VERTEX_PROJECT = "ai";
    assert.equal(providerReady("vertex"), ready);
    assert.equal(liveConfigured(), ready);
    assert.equal(phoneLiveConfigured(), ready);
  }
});

test("Vertex routes normal, design, review and image requests with an AI-only project", async t => {
  configure(t);
  delete process.env.GOOGLE_CLOUD_PROJECT;
  const models: string[] = [];
  const generateContent = async ({model}: {model: string}) => {
    models.push(model);
    return { text: "{}", candidates: [{content: {parts: [{inlineData: {data: "YQ==", mimeType: "image/jpeg"}}]}}] };
  };
  setVertexClient({ models: {
    generateContent,
    async *generateContentStream(input: { model: string }) { yield await generateContent(input); },
  } } as unknown as Pick<GoogleGenAI, "models">);
  t.after(() => setVertexClient(undefined));
  const input = { system: "test", contents: [{role: "user", parts: [{text: "test"}]}], schema: {type: "object"} };
  await generateJson(input);
  await generateJson({...input, purpose: "design"});
  await generateJson({...input, purpose: "review"});
  assert.equal(vertexStatus().reviewModel, "review");
  process.env.VERTEX_REVIEW_MODEL = "";
  await generateJson({...input, purpose: "review"});
  const image = {prompt: "test", aspectRatio: "1:1"};
  assert.equal((await generateImageData(image))?.model, "gemini-nano-banana-3");
  process.env.GEMINI_IMAGE_MODEL = "custom-image";
  await generateImageData(image);
  assert.deepEqual(models, ["chat", "design", "review", "chat", "gemini-nano-banana-3", "custom-image"]);
});
