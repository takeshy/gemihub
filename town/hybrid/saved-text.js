import { getGenerativeModel, InferenceMode, InferenceSource } from "firebase/ai";
import { ON_DEVICE_IO } from "./device-text.js";

// Both town entry points require positive SDK confirmation before labeling a saved answer.
export async function generateSavedText(ai, cloudModel, prompt, schema, language, signal) {
  const io = language ? { ...ON_DEVICE_IO, expectedOutputs: [{ type: "text", languages: [language] }] } : ON_DEVICE_IO;
  if (!window.LanguageModel?.create || await window.LanguageModel.availability(io) !== "available")
    throw new Error("Nano is not ready");
  signal.throwIfAborted();
  const model = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: {
      createOptions: { ...io, signal },
      promptOptions: { signal, ...(schema && { responseConstraint: schema }) },
    },
    inCloudParams: { model: cloudModel },
  });
  const { response } = await model.generateContent(prompt, { signal });
  if (response.inferenceSource !== InferenceSource.ON_DEVICE) throw new Error("Unverified inference source");
  return response.text();
}
