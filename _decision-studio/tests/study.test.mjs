import assert from "node:assert/strict";
import test from "node:test";
import { empty, stance, confirmStance } from "../src/domain.ts";
import {
  append,
  changedSteps,
  eraseStudy,
  readStudy,
  researchExport,
  summarize,
} from "../src/research.ts";
import { evidenceDraft, verify } from "../src/journal.ts";

const consent = () => readStudy('{"consent":true,"events":[],"decisions":{}}');
const at = "2026-12-13T15:59:59.000Z",
  next = "2026-12-13T16:00:00.000Z";
function scenario() {
  const d = empty();
  d.input.question = "私人问题";
  d.input.doubt = "私人薪资";
  const s = stance(d);
  s.actions[0].date = "2026-12-13";
  s.reason = "私人理由";
  return confirmStance(d, s);
}
test("统计须明确同意，不追溯旧记录，排除演示且导出仅白名单", () => {
  assert.equal(readStudy('{"consent":false,"events":[],"decisions":{}}'), null);
  const d = empty(),
    study = consent();
  append(null, d, "decision_started");
  append(study, { ...d, mode: "demo" }, "decision_started");
  append(study, d, "key_point_confirmed");
  assert.equal(study.events.length, 0);
  append(study, d, "decision_started");
  append(study, d, "decision_started");
  assert.equal(study.events.length, 1);
  study.events[0].raw = "私人内容";
  assert.doesNotMatch(
    JSON.stringify(researchExport(study)),
    new RegExp("私人|" + d.id),
  );
  eraseStudy(study, d.id);
  assert.deepEqual(study, consent());
});

test("北京时间周边界、事件重传、回访、复盘、分母及无日期分组", () => {
  const s = consent(),
    d = scenario(),
    other = scenario();
  other.stance.actions[0].date = "";
  for (const doc of [d, other]) {
    append(s, { ...doc, stance: null }, "decision_started", at);
    append(s, doc, "key_point_confirmed", at);
    append(s, doc, "stance_saved", at);
    append(s, doc, "returned", at);
    append(s, doc, "review_saved", at);
  }
  assert.equal(summarize(s.events, at).progressed, 0);
  append(s, d, "action_completed", at);
  append(s, d, "revision_created", at);
  s.events.push({ ...s.events.at(-1), at: next });
  const stats = summarize(s.events, at);
  assert.equal(stats.started, 2);
  assert.equal(stats.progressed, 1);
  assert.equal(stats.completed, 1);
  assert.equal(stats.updated, 1);
  assert.equal(stats.due, 1);
  assert.equal(stats.undated, 1);
  assert.equal(stats.needs, 2);
  assert.equal(summarize(s.events, next).progressed, 0);
  append(s, d, "revision_created", next);
  assert.equal(summarize(s.events, next).progressed, 1);
  assert.equal(summarize(s.events, next).week, "2026-12-14");
  assert.doesNotMatch(JSON.stringify(researchExport(s)), /私人/);
});

test("只有后续推进有资格计入，普通保存、恢复和先标记完成均不计", () => {
  const d = scenario(),
    old = { ...d, stance: null };
  const action = d.stance.actions[0];
  const updated = verify(d, action.id, {
    ...evidenceDraft(d, action),
    answer: "已答复",
  });
  assert.deepEqual(changedSteps(d, updated), [
    "action_completed",
    "revision_created",
    "stance_saved",
  ]);
  assert.deepEqual(
    changedSteps(d, { ...d, stance: structuredClone(d.stance) }),
    [],
  );
  updated.history[0].note = "恢复第 1 版";
  assert.deepEqual(changedSteps(d, updated), []);
  d.stance.actions[0].status = "已完成";
  assert.deepEqual(changedSteps(old, d), ["stance_saved"]);
  const study = consent();
  append(study, old, "decision_started", at);
  append(study, d, "stance_saved", at);
  append(study, d, "action_completed", at);
  assert.equal(summarize(study.events, at).progressed, 0);
});
