import { careerSchema } from "./career.ts";
import { z } from "zod";
import type { Doc } from "./domain.ts";
const id = z.string().min(1).max(100),
  short = z.string().max(1000),
  long = z.string().max(14000),
  stamp = z.iso.datetime(),
  day = z.union([z.literal(""), z.iso.date()]);
const score = z.number().min(0).max(100);
const opt = z.strictObject({
  id,
  name: short,
  detail: short,
  career: careerSchema.optional(),
});
const fact = z.strictObject({
  term: z.string().max(100).optional(),
  id,
  option: z.string().max(100),
  text: long,
  source: short,
  page: z.number().int().min(0).max(10000),
  kind: z.enum(["陈述", "摘录", "假设", "未知"]),
  confirmed: z.boolean(),
});
const rate = z
  .strictObject({
    value: score.nullable(),
    factId: id.optional(),
    min: score,
    max: score,
    basis: short,
    confirmed: z.boolean(),
  })
  .refine(
    (r) =>
      r.min <= r.max &&
      (r.value === null || (r.value === r.min && r.value === r.max)) &&
      (r.value !== null ||
        !r.confirmed ||
        (r.min === 0 && r.max === 100) ||
        !!r.basis.trim()),
    "评分、区间与依据不一致",
  );
const crit = z.strictObject({
  id,
  label: short,
  weight: z.number().nonnegative(),
  anchors: short,
  confirmed: z.boolean(),
  ratings: z.record(id, rate),
});
const hard = z.strictObject({
  id,
  label: short,
  states: z.record(id, z.enum(["未知", "通过", "不通过"])),
});
export const inputSchema = z
  .strictObject({
    question: z.string().max(2000),
    doubt: short,
    deadline: day,
    options: z.array(opt).min(2).max(3),
    facts: z.array(fact).max(200),
    hard: z.array(hard).max(50),
    criteria: z.array(crit).min(2).max(8),
  })
  .refine((i) => {
    const ids = i.options.map((o) => o.id),
      all = [
        ...ids,
        ...i.criteria.map((c) => c.id),
        ...i.hard.map((h) => h.id),
        ...i.facts.map((f) => f.id),
        "doubt",
      ];
    const exact = (r: object) =>
      Object.keys(r).length === ids.length &&
      ids.every((k) => Object.hasOwn(r, k));
    return (
      new Set(all).size === all.length &&
      i.facts.every((f) => !f.option || ids.includes(f.option)) &&
      i.criteria.every(
        (c) =>
          exact(c.ratings) &&
          Object.entries(c.ratings).every(
            ([oid, r]) =>
              !r.factId ||
              i.facts.some(
                (f) => f.id === r.factId && (!f.option || f.option === oid),
              ),
          ),
      ) &&
      i.hard.every((h) => exact(h.states))
    );
  }, "选项或字段引用不一致");
const action = z.strictObject({
  optionId: id.optional(),
  id,
  target: id,
  who: short,
  question: short,
  change: short,
  date: day,
  status: z.enum(["待办", "已完成", "放弃"]),
  evidence: long,
});
const stance = z
  .strictObject({
    choice: id,
    reason: short,
    cost: short,
    change: short,
    actions: z.array(action).min(1).max(3),
  })
  .nullable();
const base = { input: inputSchema, stance };
function linked(d: z.infer<typeof inputSchema>, s: z.infer<typeof stance>) {
  if (!s) return true;
  const targets = [
    "doubt",
    ...d.facts.map((v) => v.id),
    ...d.criteria.map((v) => v.id),
    ...d.hard.map((v) => v.id),
  ];
  return (
    [...d.options.map((o) => o.id), "先核实", "暂缓"].includes(s.choice) &&
    s.actions.every(
      (a) =>
        targets.includes(a.target) &&
        (!a.optionId || d.options.some((o) => o.id === a.optionId)),
    ) &&
    new Set(s.actions.map((a) => a.id)).size === s.actions.length
  );
}
const edition = z
  .strictObject({ ...base, id, time: stamp, note: short })
  .refine((e) => linked(e.input, e.stance));
export const sentence = z.strictObject({
  text: z.string().min(1).max(800),
  basisIds: z.array(id).min(1).max(10),
  kind: z.enum(["引用", "假设"]),
});
export const scene = z.strictObject({
  optionId: id,
  parts: z.array(sentence).length(4),
});
const experience = z.strictObject({
  runSource: z.enum(["live", "fixture", "offline"]).optional(),
  pair: z.array(id).length(2),
  key: long.max(200000),
  source: id,
  questions: z.array(short).min(3).max(5),
  scenes: z.array(scene).length(2),
  model: short.optional(),
  promptVersion: short.optional(),
});
const doc = z
  .strictObject({
    ...base,
    schemaVersion: z.union([z.literal(1), z.literal(2)]),
    draft: stance.unwrap().optional(),
    pendingMaterials: z
      .array(
        z.strictObject({
          id,
          kind: fact.shape.kind.optional(),
          option: z.string().max(100),
          source: short,
          page: z.number().int().min(0).max(10000),
          text: long,
          term: z.string().max(100),
          selected: z.boolean(),
        }),
      )
      .max(200)
      .optional(),
    id,
    mode: z.enum(["demo", "personal"]),
    sample: z.number().int().min(-1).max(2),
    revealed: z.boolean(),
    rev: id,
    history: z.array(edition),
    answers: z.record(z.string().max(2000), short),
    experiences: z.array(experience),
    reviews: z.array(z.strictObject({ time: stamp, text: long, revision: id })),
    updated: stamp,
  })
  .refine((d) => {
    if (
      (d.pendingMaterials &&
        new Set(d.pendingMaterials.map((p) => p.id)).size !==
          d.pendingMaterials.length) ||
      !linked(d.input, d.stance) ||
      !linked(d.input, d.draft ?? null) ||
      d.pendingMaterials?.some(
        (p) => p.option && !d.input.options.some((o) => o.id === p.option),
      ) ||
      (d.mode === "demo" && d.sample < 0)
    )
      return false;
    const revisions = new Map([
      ...d.history.map((h) => [h.id, h.input] as const),
      [d.rev, d.input] as const,
    ]);
    return (
      revisions.size === d.history.length + 1 &&
      d.reviews.every((r) => revisions.has(r.revision)) &&
      d.experiences.every((e) => {
        const i = revisions.get(e.source);
        return (
          i &&
          new Set(e.pair).size === 2 &&
          e.pair.every(
            (k) =>
              i.options.some((o) => o.id === k) &&
              e.scenes.filter((s) => s.optionId === k).length === 1,
          ) &&
          e.scenes.every((s) =>
            s.parts.every((p) =>
              p.basisIds.every((k) =>
                i.facts.some(
                  (f) => f.id === k && (!f.option || f.option === s.optionId),
                ),
              ),
            ),
          )
        );
      })
    );
  });
export function readDoc(raw: unknown): Doc {
  const result = doc.safeParse(raw);
  if (!result.success) throw Error("记录版本、字段或引用无效，无法导入。");
  return { ...result.data, schemaVersion: 2 };
}
export const taskSchema = z.enum([
  "draft",
  "experience",
  "next-step",
  "challenge",
  "communication",
]);
export const runSchema = z.strictObject({
  requestId: z.uuid(),
  revision: id,
  decisionId: id,
  input: inputSchema,
  pair: z.array(id).max(2),
  position: z.string().max(14000),
  task: taskSchema,
});
const suggestion = short.refine((text) => !!text.trim());
export const draftResult = z.strictObject({
  facts: z
    .array(
      z.strictObject({
        optionId: z.string().max(100),
        basisId: id,
        text: suggestion,
      }),
    )
    .max(8),
  questions: z.array(suggestion).max(3),
});
export const experienceResult = z.strictObject({
  questions: z.array(suggestion).min(3).max(5),
  scenes: z.array(scene).length(2),
});
export const nextResult = z.strictObject({
  reason: short,
  question: suggestion,
  who: suggestion,
  change: suggestion,
  target: id,
});
export const challengeResult = z.strictObject({
  points: z
    .array(
      z.strictObject({
        angle: z.enum(["支持", "反对", "遗漏", "失败假设"]),
        optionId: id,
        basisIds: z.array(id).min(1).max(5),
        text: suggestion,
        question: suggestion,
      }),
    )
    .length(4)
    .refine((points) => new Set(points.map((p) => p.angle)).size === 4),
});
export const communicationResult = z.strictObject({
  optionId: z.string().max(100),
  recipient: suggestion,
  message: suggestion,
  change: suggestion,
});
export type RequestData = z.infer<typeof runSchema>;
// Context supplied from the action editor is explicit. A free-form note is
// also accepted for a standalone communication draft.
function communicationContext(raw: string) {
  try {
    const context: unknown = JSON.parse(raw);
    if (context && typeof context === "object")
      return context as Record<string, unknown>;
  } catch {
    // Free-form context
  }
  return {};
}
export function checkTask(body: RequestData) {
  const { task, input, pair, position } = body;
  const optionExists = (id: string) => input.options.some((o) => o.id === id);
  const bases = input.facts.filter(
    (f) => f.confirmed && f.kind !== "未知" && f.text.trim(),
  );
  if (pair.some((id) => !optionExists(id)))
    throw Error("所选方案已变化，请重新选择。");
  if (
    task === "experience" &&
    (new Set(pair).size !== 2 ||
      !pair.every((id) => bases.some((f) => !f.option || f.option === id)))
  )
    throw Error("请为两个方案都勾选已确认的依据。");
  if (task === "challenge" && !bases.length)
    throw Error("请至少勾选一条已确认的依据。");
  if (task === "communication") {
    const { optionId, question } = communicationContext(position);
    if (optionId && (typeof optionId !== "string" || !optionExists(optionId)))
      throw Error("请重新选择核实对象。");
    if (
      !position.trim() ||
      (question !== undefined &&
        (typeof question !== "string" || !question.trim()))
    )
      throw Error("请先写下想核实的问题。");
  }
}
export function validateOutput(body: RequestData, raw: unknown) {
  checkTask(body);
  const facts = new Map(body.input.facts.map((f) => [f.id, f]));
  const validBasis = (key: string, option: string) => {
    const f = facts.get(key);
    return !!(
      f?.confirmed &&
      f.kind !== "未知" &&
      f.text.trim() &&
      (!f.option || f.option === option)
    );
  };
  if (body.task === "challenge") {
    const r = challengeResult.parse(raw);
    for (const p of r.points) {
      if (
        !body.input.options.some((o) => o.id === p.optionId) ||
        p.basisIds.some((key) => !validBasis(key, p.optionId))
      )
        throw Error("质疑依据不适用于该方案。");
    }
    return r;
  }
  if (body.task === "communication") {
    const r = communicationResult.parse(raw);
    const { optionId, role } = communicationContext(body.position);
    if (
      (r.optionId && !body.input.options.some((o) => o.id === r.optionId)) ||
      (optionId !== undefined && r.optionId !== optionId) ||
      (role && r.recipient !== role)
    )
      throw Error("沟通对象与所选方案不符。");
    return r;
  }
  if (body.task === "draft") {
    const d = draftResult.parse(raw);
    for (const f of d.facts) {
      const src = facts.get(f.basisId);
      if (
        !src?.confirmed ||
        src.kind === "未知" ||
        !f.text.trim() ||
        !src.text.includes(f.text) ||
        (f.optionId && !body.input.options.some((o) => o.id === f.optionId)) ||
        (src.option && src.option !== f.optionId)
      )
        throw Error("摘录或选项与原文不符");
    }
    return d;
  }
  if (body.task === "next-step") {
    const r = nextResult.parse(raw);
    if (
      ![
        "doubt",
        ...body.input.facts.map((f) => f.id),
        ...body.input.hard.map((h) => h.id),
        ...body.input.criteria.map((c) => c.id),
      ].includes(r.target)
    )
      throw Error("行动对象无效");
    return r;
  }
  const r = experienceResult.parse(raw);
  if (
    new Set(body.pair).size !== 2 ||
    body.pair.some(
      (id) => r.scenes.filter((s) => s.optionId === id).length !== 1,
    )
  )
    throw Error("场景与选项不对应");
  for (const s of r.scenes)
    for (const p of s.parts) {
      const refs = p.basisIds.map((k) => facts.get(k));
      if (
        p.basisIds.some((id) => !validBasis(id, s.optionId)) ||
        !p.text.trim()
      )
        throw Error("场景依据不适用");
      if (
        p.kind === "引用" &&
        !refs.some((f) => f!.kind !== "假设" && f!.text.includes(p.text))
      )
        throw Error("引用必须逐字来自已确认材料");
    }
  return r;
}
