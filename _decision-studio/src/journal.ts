import {
  compute,
  edit,
  targets,
  uid,
  type Doc,
  type Action,
  type Edition,
  type Input,
} from "./domain.ts";

import type { Career } from "./career.ts";
const careerLabels: Record<keyof Career, string> = {
  currency: "币种",
  city: "城市",
  monthly: "税前月薪",
  months: "保证发薪月数",
  allowance: "每月固定津贴",
  bonusLow: "保守年奖金",
  bonusBase: "基准年奖金",
  bonusHigh: "积极年奖金",
  bonusTerms: "奖金兑现条件",
  signing: "首年签字费及一次性补贴",
  equity: "股权与归属条件",
  relocation: "首年搬迁费用",
  rent: "月租",
  food: "每月餐饮",
  transport: "每月交通",
  other: "每月其他支出",
  netMonthly: "平均每月到手收入",
  days: "每周到岗天数",
  workDays: "每周工作天数",
  hours: "每天工时",
  weeks: "每年工作周数",
  commute: "单程通勤分钟数",
  weekends: "每月周末工作天数",
  responsibility: "职责与权限安排",
};

export function optionName(i: Input, id?: string) {
  return i.options.find((o) => o.id === id)?.name || id || "共同";
}
export function positionName(i: Input, id?: string) {
  return id
    ? (i.options.some((o) => o.id === id) ? "倾向 " : "") + optionName(i, id)
    : "未确认";
}
export function results(i: Input) {
  try {
    const { rows, trial } = compute(i);
    return rows.map((r) => {
      const low = r.low.toFixed(1),
        high = r.high.toFixed(1);
      let text = r.status;
      if (r.status === "合格" && !r.complete && r.low === 0 && r.high === 100)
        text = "待补充评分";
      else if (r.status === "合格")
        text +=
          " · " +
          (trial ? "试算 " : "") +
          (r.complete ? low + " 分" : low + "–" + high + " 分（待核实）");
      return { id: r.id, name: r.name, text };
    });
  } catch {
    return i.options.map((o) => ({
      id: o.id,
      name: o.name,
      text: "暂时无法计算，请检查尺度与权重",
    }));
  }
}
export function taskScope(i: Input, a: Action) {
  return [
    optionName(i, a.optionId),
    targets(i).find((t) => t.id === a.target)?.label,
  ]
    .filter(Boolean)
    .join(" · ");
}

export type Verification = {
  answer: string;
  source: string;
  target: string;
  optionId: string;
  value: string;
  nextDoubt: string;
};
export function evidenceDraft(d: Doc, a: Action): Verification {
  const read = (field: keyof Verification, fallback = "") =>
    d.answers["verification/" + a.id + "/" + field] ?? fallback;
  const id = read("target", a.target);
  const target = targets(d.input).some((t) => t.id === id) ? id : "";
  const linked = d.input.facts.find((f) => f.id === target);
  const optionId = linked?.option || read("optionId", a.optionId || "");
  return {
    answer: read("answer"),
    source: read("source", a.who),
    target,
    optionId: d.input.options.some((o) => o.id === optionId) ? optionId : "",
    value: read("value"),
    nextDoubt: read("nextDoubt"),
  };
}

/** Simulate a single, explicitly scoped follow-up. Do not commit while previewing. */
export function verify(d: Doc, actionId: string, v: Verification): Doc {
  const a = d.stance?.actions.find((a) => a.id === actionId);
  if (!d.stance || !a || d.draft)
    throw Error("先确认手记中的立场和行动，再更新回访。");
  const answer = v.answer.trim();
  if (!answer) throw Error("先记下对方的回答或刚刚核实的事实。");
  if (
    answer.length > 1000 ||
    v.source.length > 1000 ||
    v.nextDoubt.length > 1000
  )
    throw Error("单项内容请控制在 1000 个字以内。");
  const { optionId, target, value } = v;
  const option = d.input.options.find((o) => o.id === optionId);
  if (optionId && !option) throw Error("这个选项已被移除，请重新选择。");
  const linked = d.input.facts.find((f) => f.id === target);
  const hard = d.input.hard.find((h) => h.id === target);
  const criterion = d.input.criteria.find((c) => c.id === target);
  if (!hard && !criterion && !linked && target !== "doubt" && target !== "")
    throw Error("请重新选择要更新的内容。");
  if ((hard || criterion) && !option)
    throw Error("这次只更新一个选项，请先指定。");
  if (linked?.option && linked.option !== optionId)
    throw Error("答案要与原材料属于同一选项。");
  if (hard && !(value === "通过" || value === "不通过" || value === "未知"))
    throw Error("请选择核实后的条件状态。");
  const score = Number(value);
  if (
    criterion &&
    (!value.trim() || !Number.isFinite(score) || score < 0 || score > 100)
  )
    throw Error("请按原尺度填写 0 到 100 的新评分。");
  const resolve = linked?.kind === "未知" && linked.option === optionId;
  if (!resolve && d.input.facts.length >= 200)
    throw Error("材料已达 200 条，请先整理后再回访。");
  const factId = resolve ? linked.id : uid();
  const next = edit(
    d,
    (i) => {
      const fact = {
        id: factId,
        option: optionId,
        text: answer,
        source: v.source.trim() || "本人回访",
        kind: "陈述" as const,
        page: 0,
        confirmed: true,
      };
      if (resolve) i.facts[i.facts.findIndex((f) => f.id === linked.id)] = fact;
      else i.facts.push(fact);
      if (target === "doubt") i.doubt = v.nextDoubt.trim();
      if (hard)
        i.hard.find((h) => h.id === target)!.states[optionId] = value as
          | "通过"
          | "不通过"
          | "未知";
      if (criterion)
        i.criteria.find((c) => c.id === target)!.ratings[optionId] = {
          value: score,
          min: score,
          max: score,
          basis: answer,
          factId,
          confirmed: true,
        };
    },
    ("回访 · " + a.question).slice(0, 1000),
  );
  const s = structuredClone(d.stance);
  const action = s.actions.find((x) => x.id === a.id)!;
  action.evidence = answer;
  action.status = "已完成";
  action.target = target || factId;
  if (optionId) action.optionId = optionId;
  else delete action.optionId;
  const answers = { ...d.answers };
  for (const field of Object.keys(v))
    delete answers["verification/" + a.id + "/" + field];
  return { ...next, stance: s, draft: undefined, answers };
}
export function diff(
  before: Pick<Edition, "input" | "stance">,
  after: Pick<Edition, "input" | "stance">,
) {
  const items: string[] = [];
  const compare = (label: string, a?: string | number, b?: string | number) => {
    if (a !== b)
      items.push(
        label +
          " · " +
          (a || a === 0 ? a : "未填") +
          " → " +
          (b || b === 0 ? b : "未填"),
      );
  };
  const i = before.input,
    n = after.input;
  compare(
    "立场",
    positionName(i, before.stance?.choice),
    positionName(n, after.stance?.choice),
  );
  compare("决定", i.question, n.question);
  compare("关键未知", i.doubt, n.doubt);
  compare("截止日期", i.deadline, n.deadline);
  compare("理由", before.stance?.reason, after.stance?.reason);
  compare("愿意承担的代价", before.stance?.cost, after.stance?.cost);
  compare("改变立场的条件", before.stance?.change, after.stance?.change);
  const summarize = <T extends { id: string }>(
    label: string,
    old: T[],
    current: T[],
    render: (item: T) => string,
  ) => {
    for (const item of old)
      if (!current.some((c) => c.id === item.id))
        items.push("移除" + label + " · " + render(item));
    for (const item of current) {
      const previous = old.find((c) => c.id === item.id);
      if (!previous) items.push("新增" + label + " · " + render(item));
      else if (JSON.stringify(previous) !== JSON.stringify(item))
        items.push("更新" + label + " · " + render(item));
    }
  };
  summarize(
    "材料",
    i.facts,
    n.facts,
    (f) => optionName(n, f.option) + " · " + f.kind + " · " + f.text,
  );
  for (const old of i.options)
    if (!n.options.some((o) => o.id === old.id))
      items.push("移除选项 · " + old.name);
  for (const option of n.options) {
    const old = i.options.find((o) => o.id === option.id);
    if (!old) items.push("新增选项 · " + option.name);
    else {
      compare("选项名称", old.name, option.name);
      compare(option.name + " · 背景", old.detail, option.detail);
    }
    for (const key of Object.keys(careerLabels) as (keyof Career)[])
      compare(
        option.name + " · " + careerLabels[key],
        old?.career?.[key],
        option.career?.[key],
      );
  }
  summarize(
    "行动",
    before.stance?.actions || [],
    after.stance?.actions || [],
    (a) => a.status + " · " + a.question,
  );
  for (const h of n.hard) {
    const old = i.hard.find((v) => v.id === h.id);
    compare("必要条件", old?.label, h.label);
    for (const o of n.options)
      compare(o.name + " · " + h.label, old?.states[o.id], h.states[o.id]);
  }
  for (const h of i.hard)
    if (!n.hard.some((v) => v.id === h.id))
      items.push("移除必要条件 · " + h.label);
  for (const c of n.criteria) {
    const old = i.criteria.find((v) => v.id === c.id);
    compare("维度", old?.label, c.label);
    compare(c.label + " 权重", old?.weight, c.weight);
    compare(c.label + " 尺度", old?.anchors, c.anchors);
    if (old)
      compare(
        c.label + " 尺度确认",
        old.confirmed ? "已确认" : "待确认",
        c.confirmed ? "已确认" : "待确认",
      );
    for (const o of n.options) {
      const format = (r: (typeof c.ratings)[string] | undefined) =>
        !r
          ? undefined
          : !r.confirmed
            ? "待核实"
            : (r.value ?? r.min + "–" + r.max);
      compare(
        o.name + " · " + c.label,
        format(old?.ratings[o.id]),
        format(c.ratings[o.id]),
      );
    }
  }
  for (const c of i.criteria)
    if (!n.criteria.some((v) => v.id === c.id))
      items.push("移除维度 · " + c.label);
  return items;
}

export const roles = [
  "招聘方 / HR",
  "未来主管",
  "未来同事",
  "家人或伴侣",
  "其他",
];
export const purposes = ["核实情况", "协商条件", "争取考虑时间"];
export function script(role: string, question: string, purpose = purposes[0]) {
  const templates = [
    [
      "您好，谢谢您介绍这个机会。我想在回复前确认一下，",
      "如果方便，能否把适用条件和具体口径用邮件发我一份？",
    ],
    [
      "您好，我希望提前了解入职后的实际安排。想请教您，",
      "可以用最近一个项目举例说明吗？",
    ],
    [
      "你好，想听听你在团队里的实际体验。",
      "你最近一次遇到这种情况时，大家是怎么处理的？",
    ],
    [
      "我想听听你对这次选择的想法。",
      "我们可以一起看看，哪些影响能接受，哪些需要提前安排。",
    ],
    [
      "您好，我想再核实一件事。",
      "如果暂时不确定，能告诉我可以找谁进一步确认吗？",
    ],
  ];
  const [start, end] = templates[roles.indexOf(role)] || templates[4];
  const q =
    question.trim().replace(/[。？！?!，,；;]+$/, "") ||
    "这件事目前有哪些确定的安排";
  if (purpose === purposes[1])
    return (
      start +
      q +
      "？\n这项安排对我的决定很重要。有没有可以调整的空间？如果有其他可行方案，我也愿意一起讨论。"
    );
  if (purpose === purposes[2])
    return (
      start +
      q +
      "？\n想等这点明确之后再做决定，方便多给我一点考虑时间吗？我们可以约定一个新的回复日期。"
    );
  return start + q + "？\n" + end;
}
