import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  empty,
  edit,
  addOption,
  removeOption,
  confirmStance,
  stance,
  compute,
  sceneKey,
} from "../src/domain.ts";
import { makeCase, cases, applyReply } from "../src/cases.ts";
import { readDoc } from "../src/schema.ts";
const clone = (o) => JSON.parse(JSON.stringify(o));
test("v1 original case migrates without losing identity, citations or answers", () => {
  const raw = JSON.parse(
    readFileSync(new URL("./fixtures/demo-v1.json", import.meta.url)),
  );
  assert.equal(raw.schemaVersion, 1);
  const upgraded = readDoc(raw);
  assert.deepEqual(upgraded, { ...raw, schemaVersion: 2 });
  assert.deepEqual(readDoc(clone(upgraded)), upgraded);
  assert.equal(
    sceneKey(upgraded.input, upgraded.experiences[0].pair),
    upgraded.experiences[0].key,
  );
});
for (const [sample, c] of cases.entries()) {
  test(
    c.slug +
      " · immutable first position, stable IDs, positive, negative and ambiguous replies",
    () => {
      const d = makeCase(sample),
        [a, b] = d.input.options;
      d.answers.initial = b.id;
      for (let mode = 0; mode < 3; mode++)
        for (let branch = 0; branch < 3; branch++) {
          const original = clone(d),
            next = applyReply(d, mode, branch),
            i = next.input;
          const id = c.target ? b.id : a.id,
            other = c.target ? a.id : b.id;
          assert.deepEqual(d, original);
          assert.deepEqual(clone(readDoc(clone(next))), clone(next));
          const restored = readDoc(clone(next));
          assert.equal(
            sceneKey(restored.input, restored.experiences[1].pair),
            restored.experiences[1].key,
          );
          assert.equal(next.history.at(-1).stance.choice, b.id);
          assert.equal(next.input.facts.at(-1).option, id);
          assert.equal(next.input.facts.at(-1).text, c.replies[branch]);
          assert.equal(next.draft.actions[0].optionId, id);
          assert.equal(next.draft.actions[0].question, c.next[branch]);
          assert.equal(i.hard.length, mode === 0 ? 1 : 0);
          assert.equal(
            compute(i).rows[c.target].status,
            mode === 0 ? ["不满足", "合格", "待核实"][branch] : "合格",
          );
          assert.deepEqual(
            i.criteria[1].ratings[other],
            d.input.criteria[1].ratings[other],
          );
          assert.equal(i.criteria[1].ratings[id].value, c.changes[branch]);
          assert.equal(compute(i).rows[c.target].complete, branch !== 2);
          assert.equal(
            next.experiences[1].key,
            sceneKey(i, next.experiences[1].pair),
          );
          assert.throws(() => applyReply(next, mode, branch));
        }
    },
  );
}
test("An edited choice keeps action text but removes invalid references", () => {
  const d = empty();
  addOption(d.input);
  const id = d.input.options[2].id,
    s = stance(d);
  s.choice = id;
  Object.assign(s.actions[0], {
    optionId: id,
    target: d.input.criteria[1].id,
    question: "问清时间",
  });
  const old = confirmStance(d, s);
  const next = edit(
    old,
    (i) => {
      removeOption(i, id);
      i.criteria[1].id = crypto.randomUUID();
    },
    "修改",
  );
  assert.equal(next.stance, null);
  assert.equal(next.draft.choice, "先核实");
  assert.equal(next.draft.actions[0].optionId, undefined);
  assert.equal(next.draft.actions[0].question, "问清时间");
  assert.equal(next.draft.actions[0].target, "doubt");
  assert.equal(next.history[0].stance.choice, id);
  assert.equal(confirmStance(readDoc(next), next.draft).draft, undefined);
});
test("Reject incompatible material drafts, financial fields and stale action references", () => {
  const d = makeCase(1);
  d.draft = stance(d);
  d.pendingMaterials = [
    {
      id: "p",
      option: "",
      source: "邮件",
      term: "奖金",
      page: 1,
      text: "待确认",
      selected: true,
    },
  ];
  readDoc(d);
  for (const change of [
    (x) => x.pendingMaterials.push(x.pendingMaterials[0]),
    (x) => (x.draft.actions[0].optionId = "missing"),
    (x) => (x.input.options[0].career.commute = -1),
    (x) => (x.pendingMaterials[0].option = "missing"),
  ]) {
    const v = clone(d);
    change(v);
    assert.throws(() => readDoc(v));
  }
});

test("Editorial scenarios have balanced length across all reply paths", () => {
  for (const sample of [0, 1, 2])
    for (const branch of [0, 1, 2]) {
      const d = applyReply(makeCase(sample), 1, branch);
      const lengths = d.experiences
        .at(-1)
        .scenes.map((s) =>
          s.parts.reduce((total, p) => total + p.text.length, 0),
        );
      assert.ok(lengths.every((n) => n >= 250 && n <= 400));
      assert.ok(Math.max(...lengths) <= 1.2 * Math.min(...lengths));
    }
});
