// The saved viewer initializes its own SDK inside a network-disabled document on submit.
import { initializeApp } from "firebase/app";
import { getAI, GoogleAIBackend } from "firebase/ai";
import config from "../site/hybrid-config.json";
import { generateSavedText } from "../hybrid/saved-text.js";

window.generateSavedText = (prompt, schema, language, signal) => {
  if (!config.firebase?.appId) throw new Error("Firebase is not configured.");
  const app = initializeApp(config.firebase, "saved-nakazaki");
  const ai = getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true });
  return generateSavedText(ai, config.cloudModel, prompt, schema, language, signal);
};
