import assert from "node:assert/strict";
import test from "node:test";
import { answerSavedQuestion } from "../offline/nano-answer.js";
import { openingHoursSpecification } from "../hybrid/schema-org.js";

function cafe(id, hours) {
  const { weekly, exceptions } = openingHoursSpecification(hours);
  return { id, name: id, category: "喫茶店", weekly, exceptions, description: id + "の紹介" };
}
const shops = [
  cafe("青", { regular: "10:00–19:00", closedDates: ["2026-12-06"] }),
  cafe("白", { regular: "10:00–19:00", specialDays: [{ date: "2026-12-06", start: "16:30", end: "18:30" }] }),
  cafe("赤", {}),
];
const input = { question: "日曜の夕方に開いている喫茶店は？", shops,
  now: new Date("2026-11-29T15:30:00Z") }; // Already Monday in Osaka.
const plan = { kind: "open", ids: ["青", "白", "赤"], day: "sun", time: "17:00" };
const run = q => answerSavedQuestion({ ...input, generate: async () => JSON.stringify(q) });

test("saved QA evaluates the next local Sunday, including exceptional and unknown hours", async () => {
  const result = await run(plan);
  assert.match(result.text, /2026-12-06 17:00/);
  assert.match(result.text, /営業予定：白/);
  assert.match(result.text, /営業時間不明：赤/);
  assert.doesNotMatch(result.text, /青/);
  assert.match((await run({ ...plan, kind: "hours", ids: ["白"] })).text, /2026-12-06 16:30–18:30/);
  assert.match((await run({ ...plan, kind: "hours", ids: ["青"] })).text, /休業/);
  assert.match((await run({ ...plan, ids: ["赤"] })).text, /不明/);
  assert.match((await run({ ...plan, day: "", time: "" })).text, /2026-11-30 00:30/);
});

test("unknown IDs and invalid date/time plans fail closed", async () => {
  for (const bad of [{ ids: ["unlisted"] }, { day: "2026-02-30" }, { time: "25:00" }, { day: 42 }])
    await assert.rejects(run({ ...plan, ...bad }));
  assert.match((await run({ ...plan, ids: [] })).text, /見つかりません/);
});

test("about one shop only sends its own full facts to the answering model", async () => {
  const prompts = [];
  const result = await answerSavedQuestion({ ...input, question: "青はどんなお店？", generate: async prompt => {
    prompts.push(prompt);
    return prompts.length === 1 ? JSON.stringify({ ...plan, kind: "about", ids: ["青"] }) : "青は喫茶店です。";
  } });
  assert.match(prompts[1], /青の紹介/);
  assert.doesNotMatch(prompts[1], /白の紹介|赤の紹介/);
  assert.equal(result.text, "青は喫茶店です。");
});

test("history, bookings and totals never enter inference from the saved page", async () => {
  for (const question of ["さっきの店は？","二人で合計いくら？","空席を予約したい"]) {
    const result = await answerSavedQuestion({ ...input, question, generate: () => assert.fail() });
    assert.equal(result.usedNano, undefined);
  }
});
