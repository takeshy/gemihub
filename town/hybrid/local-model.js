import { ON_DEVICE_IO } from "./device-text.js";

// Shared by the public guide and the saved guide. No network fallback.
export async function localText(prompt, schema, language, signal) {
  const model = globalThis.LanguageModel;
  const options = language ? { ...ON_DEVICE_IO, expectedOutputs: [{ type: "text", languages: [language] }] } : ON_DEVICE_IO;
  if (!model?.create || await model.availability(options) !== "available") throw new Error("Device model unavailable");
  signal.throwIfAborted();
  const session = await model.create({ ...options, signal });
  try {
    return await session.prompt(prompt, { signal, ...(schema && { responseConstraint: schema }) });
  } finally { session.destroy(); }
}
