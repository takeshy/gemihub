import { GoogleGenAI } from "@google/genai";

// AI may use a different project from Firestore, including in local demo mode.
export const vertexProject = () => process.env.VERTEX_PROJECT || process.env.GOOGLE_CLOUD_PROJECT;

export function vertexClient(location = process.env.GOOGLE_CLOUD_LOCATION || "global") {
  return new GoogleGenAI({ vertexai: true, project: vertexProject(), location });
}
