import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test, type TestContext } from "node:test";
import { WebSocket } from "ws";
import type { LiveServerMessage } from "@google/genai";
import { connectRealtime } from "../server/openai-realtime.ts";
import { phoneTools } from "../server/phone-reception.ts";
import { voiceRoute } from "../server/voice.ts";

class Socket extends EventEmitter {
  readyState: number = WebSocket.OPEN;
  sent: any[] = [];
  send(data: string) { this.sent.push(JSON.parse(data)); }
  receive(type: string, payload = {}) { this.emit("message", JSON.stringify({type, ...payload})); }
  close() { this.readyState = WebSocket.CLOSED; }
}

async function fixture(t: TestContext, phone: boolean) {
  const socket = new Socket();
  const messages: LiveServerMessage[] = [];
  const opening = connectRealtime({
    model: "gpt-realtime-2.1", config: {systemInstruction: "test", tools: [{functionDeclarations: phoneTools()}]},
    callbacks: { onmessage: message => messages.push(message) },
  }, phone, socket as unknown as WebSocket);
  socket.emit("open");
  const setup = socket.sent[0].session;
  assert.equal(setup.instructions, "test");
  assert.equal(setup.tools.find((tool: {name: string}) => tool.name === "create_booking").parameters.properties.optionIds.items.type, "string");
  socket.receive("session.updated");
  const live = await opening;
  t.after(() => live.close());
  return {socket, live, messages, setup};
}

test("voice routes use only the selected provider and preserve the Vertex phone override", t => {
  const env = process.env;
  process.env = {...env, VERTEX_PROJECT: "ai", VERTEX_LIVE_MODEL: "gemini", PHONE_LIVE_MODEL: "phone",
    OPENAI_API_KEY: "test", OPENAI_LIVE_MODEL: "realtime"};
  t.after(() => { process.env = env; });
  assert.equal(voiceRoute("vertex")?.model, "gemini");
  assert.equal(voiceRoute("vertex", true)?.model, "phone");
  assert.equal(voiceRoute("openai")?.model, "realtime");
  assert.equal(voiceRoute("openai", true)?.mulaw, true);
  process.env.OPENAI_API_KEY = "";
  assert.equal(voiceRoute("openai", true), undefined);
  process.env.OPENAI_API_KEY = "test";
  process.env.OPENAI_LIVE_MODEL = "";
  assert.equal(voiceRoute("openai"), undefined);
});

test("Realtime browser voice resamples PCM, waits for transcription and interrupts queued playback", async t => {
  const {socket, live, messages, setup} = await fixture(t, false);
  assert.deepEqual(setup.audio.input.format, {type:"audio/pcm", rate:24000});
  live.sendClientContent({turns:[{role:"user",parts:[{text:"context"}]}], turnComplete:false});
  assert.equal(socket.sent.at(-1).item.content[0].text, "context");
  for (const length of [3,5]) live.sendRealtimeInput({audio:{data: Buffer.alloc(length * 2).toString("base64")}});
  assert.equal(socket.sent.slice(2).reduce((sum, event) => sum + Buffer.byteLength(event.audio, "base64"), 0), 24);
  socket.receive("input_audio_buffer.committed",{item_id:"question"});
  assert.equal(socket.sent.at(-1).type,"response.create");
  socket.receive("response.output_audio.delta",{item_id:"out", content_index:0, delta:Buffer.alloc(48000).toString("base64")});
  socket.receive("response.output_audio_transcript.delta",{delta:"Hello"});
  socket.receive("response.done",{response:{status:"completed",id:"answer"}});
  assert.equal(messages.at(-1)?.serverContent?.outputTranscription?.text,"Hello");
  socket.receive("conversation.item.input_audio_transcription.completed",{item_id:"question",transcript:"Hi"});
  assert.equal(messages.at(-2)?.serverContent?.inputTranscription?.text,"Hi");
  assert.equal(messages.at(-1)?.serverContent?.turnComplete,true);
  socket.receive("input_audio_buffer.speech_started");
  assert.equal(socket.sent.at(-1).type,"conversation.item.truncate");
  assert.equal(messages.at(-1)?.serverContent?.interrupted,true);
});

test("Twilio audio stays in mu-law and only completed Realtime calls are dispatched once", async t => {
  const {socket, live, messages, setup} = await fixture(t, true);
  assert.equal(setup.audio.output.format.type,"audio/pcmu");
  assert.equal(setup.audio.input.format.type,"audio/pcmu");
  const data = Buffer.from([1,2,3,255]).toString("base64");
  live.sendRealtimeInput({audio:{data}});
  assert.equal(socket.sent.at(-1).audio,data);
  live.sendClientContent({turns:[{role:"user",parts:[{text:"greet"}]}],turnComplete:true});
  socket.receive("response.output_audio.delta",{delta:data,item_id:"greeting",content_index:0});
  assert.equal(messages[0].serverContent?.modelTurn?.parts?.[0].inlineData?.data,data);
  const output = ["create_booking","finish_call"].map(name=>({type:"function_call",call_id:name,name,arguments:"{}"}));
  socket.receive("response.done",{response:{status:"cancelled",id:"cancel",output}});
  assert.ok(!messages.some(message=>message.toolCall));
  const response = {status:"completed",id:"done",output};
  socket.receive("response.done",{response});
  assert.equal(messages.at(-1)?.toolCall?.functionCalls?.length,2);
  live.sendToolResponse({functionResponses:output.map(call=>({id:call.call_id,response:{ok:true}}))});
  socket.receive("response.done",{response});
  assert.equal(messages.filter(message=>message.toolCall).length,1);
  assert.deepEqual(socket.sent.slice(-3).map(item=>item.item?.call_id || item.type),["create_booking","finish_call","response.create"]);
});

test("OpenAI setup errors reject without exposing upstream details", async () => {
  const socket = new Socket();
  const opening = connectRealtime({model:"test",callbacks:{onmessage(){}}},false,socket as unknown as WebSocket);
  socket.receive("error",{error:{message:"private error"}});
  await assert.rejects(opening,{message:"OpenAI Realtime connection failed"});
  assert.equal(socket.readyState,WebSocket.CLOSED);
});
