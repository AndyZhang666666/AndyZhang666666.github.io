import type { Career } from "./career.ts";
export type Option = {
  career?: Career;
  id: string;
  name: string;
  detail: string;
};
export type Fact = {
  term?: string;
  id: string;
  option: string;
  text: string;
  source: string;
  page: number;
  kind: "陈述" | "摘录" | "假设" | "未知";
  confirmed: boolean;
};
export type Rating = {
  factId?: string;
  value: number | null;
  min: number;
  max: number;
  basis: string;
  confirmed: boolean;
};
export type Criterion = {
  id: string;
  label: string;
  weight: number;
  anchors: string;
  confirmed: boolean;
  ratings: Record<string, Rating>;
};
export type Hard = {
  id: string;
  label: string;
  states: Record<string, "通过" | "未知" | "不通过">;
};
export type Input = {
  question: string;
  options: Option[];
  facts: Fact[];
  hard: Hard[];
  criteria: Criterion[];
  doubt: string;
  deadline: string;
};
export type Action = {
  optionId?: string;
  id: string;
  target: string;
  who: string;
  question: string;
  change: string;
  date: string;
  status: "待办" | "已完成" | "放弃";
  evidence: string;
};
export type Stance = {
  choice: string;
  reason: string;
  cost: string;
  change: string;
  actions: Action[];
};
export type Edition = {
  id: string;
  time: string;
  input: Input;
  stance: Stance | null;
  note: string;
};
export type Sentence = {
  text: string;
  basisIds: string[];
  kind: "引用" | "假设";
};
export type Scene = { optionId: string; parts: Sentence[] };
export type Experience = {
  runSource?: "live" | "fixture" | "offline";
  pair: string[];
  key: string;
  source: string;
  model?: string;
  promptVersion?: string;
  questions: string[];
  scenes: Scene[];
};
export type Doc = {
  schemaVersion: 2;
  draft?: Stance;
  pendingMaterials?: Array<{
    kind?: Fact["kind"];
    id: string;
    option: string;
    source: string;
    page: number;
    text: string;
    term: string;
    selected: boolean;
  }>;
  id: string;
  mode: "demo" | "personal";
  sample: number;
  revealed: boolean;
  rev: string;
  input: Input;
  history: Edition[];
  stance: Stance | null;
  answers: Record<string, string>;
  experiences: Experience[];
  reviews: { time: string; text: string; revision: string }[];
  updated: string;
};
export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export const rating = (): Rating => ({
  value: null,
  min: 0,
  max: 100,
  basis: "",
  confirmed: false,
});
export const option = (name: string): Option => ({
  id: uid(),
  name,
  detail: "",
});
export function criterion(label: string, options: Option[]): Criterion {
  return {
    id: uid(),
    label,
    weight: 50,
    anchors: "",
    confirmed: false,
    ratings: Object.fromEntries(options.map((o) => [o.id, rating()])),
  };
}
export function empty(): Doc {
  const options = [option("选项 A"), option("选项 B")];
  return {
    schemaVersion: 2,
    id: uid(),
    mode: "personal",
    sample: -1,
    revealed: false,
    rev: uid(),
    input: {
      question: "",
      options,
      facts: [],
      hard: [],
      criteria: ["成长空间", "生活安排"].map((s) => criterion(s, options)),
      doubt: "",
      deadline: "",
    },
    history: [],
    stance: null,
    answers: {},
    experiences: [],
    reviews: [],
    updated: now(),
  };
}
export function snapshot(d: Doc, note: string): Edition {
  return {
    id: d.rev,
    time: now(),
    input: structuredClone(d.input),
    stance: structuredClone(d.stance),
    note,
  };
}
export function edit(d: Doc, change: (i: Input) => void, note: string): Doc {
  const input = structuredClone(d.input);
  change(input);
  for (const c of input.criteria)
    for (const r of Object.values(c.ratings)) {
      if (!r.factId) continue;
      const old = d.input.facts.find((f) => f.id === r.factId),
        next = input.facts.find((f) => f.id === r.factId);
      if (
        !next ||
        !next.confirmed ||
        (old &&
          (old.text !== next.text ||
            old.option !== next.option ||
            old.kind !== next.kind))
      ) {
        r.confirmed = false;
        if (!next || (next.option && c.ratings[next.option] !== r))
          delete r.factId;
      }
    }
  if (JSON.stringify(input) === JSON.stringify(d.input)) return d;
  const draft = structuredClone(d.draft ?? d.stance);
  if (draft) {
    const options = input.options.map((o) => o.id);
    if (![...options, "暂缓", "先核实"].includes(draft.choice))
      draft.choice = "先核实";
    for (const a of draft.actions) {
      if (!targets(input).some((t) => t.id === a.target)) a.target = "doubt";
      if (a.optionId && !options.includes(a.optionId)) delete a.optionId;
    }
  }
  return {
    ...d,
    ...(draft ? { draft } : {}),
    ...(d.pendingMaterials
      ? {
          pendingMaterials: d.pendingMaterials.map((p) =>
            p.option && !input.options.some((o) => o.id === p.option)
              ? { ...p, option: "", selected: false }
              : p,
          ),
        }
      : {}),
    input,
    rev: uid(),
    stance: null,
    updated: now(),
    history: [...d.history, snapshot(d, note)],
  };
}
export function removeOption(i: Input, id: string) {
  if (i.options.length <= 2) return;
  i.options = i.options.filter((o) => o.id !== id);
  i.facts = i.facts.filter((f) => f.option !== id);
  for (const c of i.criteria) delete c.ratings[id];
  for (const h of i.hard) delete h.states[id];
}
export function addOption(i: Input) {
  if (i.options.length >= 3) return;
  const o = option("选项 C");
  i.options.push(o);
  for (const c of i.criteria) c.ratings[o.id] = rating();
  for (const h of i.hard) h.states[o.id] = "未知";
}
const finite = (n: number, min: number, max = Infinity) =>
  Number.isFinite(n) && n >= min && n <= max;
export function scaleValue(raw: number, bad: number, good: number) {
  if (![raw, bad, good].every(Number.isFinite) || bad === good)
    throw Error("评分尺度需要两个不同的有限数值");
  return Math.max(0, Math.min(100, (100 * (raw - bad)) / (good - bad)));
}
export function compute(i: Input) {
  if (
    i.options.length < 2 ||
    i.options.length > 3 ||
    i.criteria.length < 2 ||
    i.criteria.length > 8
  )
    throw Error("需要 2–3 个选项和 2–8 个维度");
  const sum = i.criteria.reduce((t, c) => t + c.weight, 0);
  if (!finite(sum, Number.MIN_VALUE)) throw Error("权重总和必须大于零");
  for (const c of i.criteria)
    if (!finite(c.weight, 0)) throw Error(c.label + "的权重需要是非负有限数");
  const trial = i.criteria.some((c) => !c.confirmed || !c.anchors.trim());
  const rows = i.options.map((o) => {
    const hard = i.hard.map((h) => h.states[o.id] || "未知");
    const status = hard.includes("不通过")
      ? "不满足"
      : hard.includes("未知")
        ? "待核实"
        : "合格";
    const parts = i.criteria.map((c) => {
      const r = c.ratings[o.id];
      if (
        !r ||
        !finite(r.min, 0, 100) ||
        !finite(r.max, r.min, 100) ||
        (r.value !== null && !finite(r.value, 0, 100))
      )
        throw Error(c.label + "评分或上下界超出 0–100");
      const known = r.confirmed && r.value !== null;
      const low = known ? r.value! : r.confirmed ? r.min : 0,
        high = known ? r.value! : r.confirmed ? r.max : 100;
      return {
        id: c.id,
        label: c.label,
        low,
        high,
        known,
        weight: c.weight / sum,
        impact: ((high - low) * c.weight) / sum,
      };
    });
    return {
      id: o.id,
      name: o.name,
      status,
      parts,
      low: parts.reduce((n, p) => n + p.low * p.weight, 0),
      high: parts.reduce((n, p) => n + p.high * p.weight, 0),
      complete: parts.every((p) => p.known),
    };
  });
  return { rows, trial };
}
export function scan(i: Input, criterionId: string) {
  const { rows, trial } = compute(i),
    ok = rows.filter((r) => r.status === "合格");
  if (
    trial ||
    ok.length < 2 ||
    ok.some((r) => !r.complete) ||
    rows.some((r) => r.status === "待核实")
  )
    return null;
  const chosen = i.criteria.find((c) => c.id === criterionId)!;
  const other = i.criteria
    .filter((c) => c !== chosen)
    .reduce((n, c) => n + c.weight, 0);
  if (!other) return null;
  const baseline = (100 * chosen.weight) / (other + chosen.weight);
  const points = [
    ...new Set([...Array.from({ length: 101 }, (_, n) => n), baseline]),
  ].sort((a, b) => a - b);
  const at = (p: number) => {
    const vals = ok.map((r) => ({
      id: r.id,
      v: i.criteria.reduce(
        (n, c) =>
          n +
          (c.ratings[r.id].value! *
            (c === chosen ? p : ((100 - p) * c.weight) / other)) /
            100,
        0,
      ),
    }));
    const top = Math.max(...vals.map((v) => v.v));
    return vals
      .filter((v) => top - v.v < 1e-6)
      .map((v) => v.id)
      .sort()
      .join(",");
  };
  return {
    baseline,
    leader: at(baseline),
    changes: points
      .slice(1)
      .flatMap((p, n) =>
        at(p) !== at(points[n])
          ? [{ from: points[n], to: p, leaders: at(p) }]
          : [],
      ),
  };
}
export function sceneKey(i: Input, pair: string[]) {
  return JSON.stringify([
    i.question,
    i.options
      .filter((o) => pair.includes(o.id))
      .map(({ id, name, detail, career }) => ({
        id,
        name,
        detail,
        ...(career
          ? {
              career: Object.fromEntries(
                Object.entries(career).sort(([a], [b]) =>
                  a < b ? -1 : a > b ? 1 : 0,
                ),
              ),
            }
          : {}),
      })),
    i.facts
      .filter((f) => f.confirmed && (!f.option || pair.includes(f.option)))
      .map(({ id, option, text, source, page, kind, confirmed, term }) => ({
        id,
        option,
        text,
        source,
        page,
        kind,
        confirmed,
        term,
      })),
    pair.slice().sort(),
  ]);
}
export function blankAction(d: Doc): Action {
  return {
    id: uid(),
    target: "doubt",
    who: "",
    question: d.input.doubt,
    change: "",
    date: "",
    status: "待办",
    evidence: "",
  };
}
export function stance(d: Doc): Stance {
  return {
    choice: "先核实",
    reason: "",
    cost: "",
    change: "",
    actions: [blankAction(d)],
  };
}
export function confirmStance(d: Doc, s: Stance): Doc {
  d = { ...d };
  delete d.draft;
  if (!d.stance || JSON.stringify(d.stance) === JSON.stringify(s))
    return { ...d, stance: s };
  return {
    ...d,
    rev: uid(),
    history: [...d.history, snapshot(d, "更新立场前的记录")],
    stance: s,
  };
}
export function targets(i: Input) {
  return [
    { id: "doubt", label: i.doubt || "关键未知" },
    ...i.hard,
    ...i.criteria,
    ...i.facts.map((f) => ({ id: f.id, label: f.text })),
  ];
}

export function needsProfessional(i: Input) {
  return /药物剂量|是否停药|应该吃什么药|如何治疗|如何起诉|诉讼策略|股票买卖|该买哪只股票|证券交易策略/.test(
    i.question,
  );
}
export function selectedInput(i: Input, ids: string[]): Input {
  const data = structuredClone(i);
  data.facts = data.facts.filter((f) => ids.includes(f.id));
  for (const c of data.criteria)
    for (const [oid, r] of Object.entries(c.ratings)) {
      if (r.factId && !ids.includes(r.factId)) c.ratings[oid] = rating();
    }
  return data;
}
