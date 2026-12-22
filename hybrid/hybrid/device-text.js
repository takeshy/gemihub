// Probe with exactly the text/language capabilities requested by the SDK.
export const ON_DEVICE_IO = Object.freeze({
  expectedInputs: [{ type: "text", languages: ["en", "ja"] }],
  expectedOutputs: [{ type: "text", languages: ["en", "ja"] }],
});
