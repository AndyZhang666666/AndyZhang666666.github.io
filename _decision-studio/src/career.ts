import { z } from "zod";
import { compute, scaleValue, type Input } from "./domain.ts";

const amount = z.number().min(0).max(1_000_000_000);
const text = z.string().max(500);
export const careerSchema = z
  .strictObject({
    currency: z.string().regex(/^[A-Z]{3}$/),
    city: text,
    monthly: amount,
    months: z.number().positive().max(36),
    allowance: amount,
    bonusLow: amount,
    bonusBase: amount,
    bonusHigh: amount,
    bonusTerms: text,
    signing: amount,
    equity: text,
    relocation: amount,
    rent: amount,
    food: amount,
    transport: amount,
    other: amount,
    netMonthly: amount,
    days: z.number().min(0).max(7),
    workDays: z.number().positive().max(7),
    hours: z.number().positive().max(24),
    weeks: z.number().positive().max(53),
    commute: z.number().min(0).max(1440),
    weekends: z.number().min(0).max(10),
    responsibility: text,
  })
  .partial()
  .refine((c) => {
    const bonuses = [c.bonusLow, c.bonusBase, c.bonusHigh].filter(known);
    return bonuses.every((v, index) => index === 0 || v >= bonuses[index - 1]);
  }, "奖金假设需满足保守 ≤ 基准 ≤ 积极")
  .refine(
    (c) =>
      c.days === undefined || c.workDays === undefined || c.days <= c.workDays,
    "每周到岗天数不能超过工作天数",
  );
export type Career = z.infer<typeof careerSchema>;
export type Bonus = "bonusLow" | "bonusBase" | "bonusHigh";
export const known = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
type Maybe = number | undefined;

function total(...values: Maybe[]): Maybe {
  if (!values.every(known)) return undefined;
  return values.reduce<number>((sum, v) => sum + v, 0);
}
function times(...values: Maybe[]): Maybe {
  if (!values.every(known)) return undefined;
  return values.reduce<number>((product, v) => product * v, 1);
}
export function projection(c: Career, scenario: Bonus = "bonusBase") {
  const base = times(c.monthly, c.months);
  const fixed = total(base, times(c.allowance, 12));
  const bonus = c[scenario];
  const recurring = total(fixed, bonus);
  const first = total(recurring, c.signing);
  const living = total(c.rent, c.food, c.transport, c.other);
  const remainder = total(c.netMonthly, times(living, -1));
  const commute =
    c.days === 0 || c.commute === 0
      ? 0
      : times(c.days, c.commute, 2 / 60, c.weeks);
  const work = times(c.hours, c.workDays, c.weeks);
  const time = total(work, commute);
  return {
    base,
    fixed,
    bonus,
    recurring,
    first,
    living,
    remainder,
    commute,
    work,
    time,
    annualSpend: times(living, 12),
    firstSpend: total(times(living, 12), c.relocation),
    lower: total(fixed, c.bonusLow),
    upper: total(fixed, c.bonusHigh),
  };
}
export function matchMonthly(target: Career, reference: Career) {
  const referencePay = projection(reference).fixed;
  if (
    !known(referencePay) ||
    !target.currency ||
    target.currency !== reference.currency ||
    !target.months ||
    !known(target.allowance)
  )
    return undefined;
  const exact = (referencePay - 12 * target.allowance) / target.months;
  // Round up to cents so the proposed salary always reaches the reference.
  return Math.max(0, Math.ceil(exact * 100 - 1e-7) / 100);
}
export const careerCriteria = [
  {
    label: "独立负责范围",
    anchors: "0 执行指定任务 · 50 负责完整模块 · 100 定义目标并对最终结果负责",
    question: "入职前三个月，我能独立决定什么？由谁承担最终结果？",
  },
  {
    label: "核心业务参与",
    anchors: "0 外围支持 · 50 定期参与重要项目 · 100 直接负责核心指标",
    question: "团队今年最核心的指标是什么？我的岗位会影响其中哪一项？",
  },
  {
    label: "管理支持",
    anchors: "0 独立摸索 · 50 定期复盘 · 100 稳定辅导和资源协调",
    question: "遇到跨团队阻力时，主管通常怎么参与和支持？",
  },
  {
    label: "项目完整性",
    anchors: "0 局部执行 · 50 规划到上线 · 100 从发现问题到结果复盘",
    question: "上个同类项目里，这个岗位从哪一步参与，跟到哪一步？",
  },
  {
    label: "专业能力积累",
    anchors: "0 重复熟悉的工作 · 50 有新技能 · 100 可以独立实践并获得反馈",
    question: "有哪些需要我从头学习、并能在工作中反复实践的能力？",
  },
  {
    label: "成果可迁移性",
    anchors: "0 难以说明个人贡献 · 50 有明确产出 · 100 能说明贡献和可验证结果",
    question: "我可以用哪些指标判断自己的工作是否有效？",
  },
  {
    label: "团队资源",
    anchors: "0 资源待定 · 50 可按需协调 · 100 有明确人力、预算和优先级",
    question: "目前确认能投入这个项目的人力和时间各有多少？",
  },
  {
    label: "稳定与可逆性",
    anchors: "0 调整成本难以承担 · 50 有退路 · 100 能低成本调整方向",
    question: "如果业务方向调整，我能转到哪些岗位，审批周期多长？",
  },
];

type Scores = ReturnType<typeof compute>;
export function topQuestions(i: Input, results?: Scores) {
  const gaps: {
    optionId: string;
    target: string;
    question: string;
    label: string;
    impact: number | null;
  }[] = [];
  for (const o of i.options) {
    if (i.hard.some((h) => h.states[o.id] === "不通过")) continue;
    for (const h of i.hard)
      if (h.states[o.id] === "未知") {
        gaps.push({
          optionId: o.id,
          target: h.id,
          question:
            "能否确认「" +
            h.label +
            "」这个条件可以满足？适用范围和例外有哪些？",
          label: h.label,
          impact: null,
        });
      }
    const row = results?.rows.find((r) => r.id === o.id);
    for (const part of row?.parts || []) {
      if (part.known || part.impact <= 0) continue;
      const template = careerCriteria.find((t) => t.label === part.label);
      gaps.push({
        optionId: o.id,
        target: part.id,
        label: part.label,
        impact: part.impact,
        question:
          template?.question ||
          "关于「" + part.label + "」，可以举一个近期团队实际执行的例子吗？",
      });
    }
  }
  return gaps.sort((a, b) => (b.impact ?? 101) - (a.impact ?? 101));
}

// Weight trials always start from the saved baseline, including after reaching 100%.
export function weightTrial(
  i: Input,
  criterionId: string,
  percent: number,
): Input {
  const other = i.criteria
    .filter((c) => c.id !== criterionId)
    .reduce((n, c) => n + c.weight, 0);
  if (
    !known(percent) ||
    percent < 0 ||
    percent > 100 ||
    !other ||
    !i.criteria.some((c) => c.id === criterionId)
  )
    throw Error("无法按此比例调整");
  return {
    ...i,
    criteria: i.criteria.map((c) => ({
      ...c,
      weight:
        c.id === criterionId ? percent : (100 - percent) * (c.weight / other),
    })),
  };
}

export function weightLines(i: Input, criterionId: string) {
  const start = compute(weightTrial(i, criterionId, 0)).rows;
  const end = compute(weightTrial(i, criterionId, 100)).rows;
  return start.flatMap((r, n) =>
    r.status === "合格" && r.complete
      ? [{ id: r.id, name: r.name, index: n, from: r.low, to: end[n].low }]
      : [],
  );
}

export function ranking(scores: Scores) {
  const eligible = scores.rows
    .filter((r) => r.status === "合格")
    .sort((a, b) => b.low - a.low);
  const pending = scores.rows.some((r) => r.status === "待核实");
  if (!eligible.length)
    return pending ? "先确认必要条件" : "目前没有符合条件的选项";
  if (pending) return "先核实条件，再比较可行方案";
  if (eligible.length === 1) return "只有一个选项满足必要条件";
  if (scores.trial) return "试算中，权重与尺度待确认";
  if (eligible.some((r) => !r.complete)) return "先看差异，部分信息待核实";
  const gap = eligible[0].low - eligible[1].low;
  if (gap < 1e-6) return "当前评分并列";
  if (gap <= 0.5) return "结果很接近";
  return eligible[0].name + "在当前设定下领先";
}

type Part = Scores["rows"][number]["parts"][number];
export function impactRange(left: Part, right: Part) {
  const low = left.low * left.weight - right.high * right.weight;
  const high = left.high * left.weight - right.low * right.weight;
  return { low, high };
}

type Line = ReturnType<typeof weightLines>[number];
export const valueAt = (line: Line, p: number) =>
  line.from + ((line.to - line.from) * p) / 100;

// Intersections on the upper envelope are the only ones where the lead can change.
// Analytic roots also keep short, sub-percentage intervals visible for a third option.
export function leadChanges(lines: Line[]) {
  const points: number[] = [];
  for (let a = 0; a < lines.length; a++)
    for (let b = a + 1; b < lines.length; b++) {
      const start = lines[a].from - lines[b].from,
        end = lines[a].to - lines[b].to;
      if (Math.abs(start - end) < 1e-12) continue;
      const pct = (start / (start - end)) * 100;
      if (pct < 0 || pct > 100 || points.some((p) => Math.abs(p - pct) < 1e-9))
        continue;
      const top = Math.max(...lines.map((l) => valueAt(l, pct)));
      if (top - valueAt(lines[a], pct) < 1e-8) points.push(pct);
    }
  return points.sort((a, b) => a - b);
}

export const linkedMetrics = {
  fixed: "固定年收入",
  remainder: "月结余",
  firstSpend: "首年生活与搬迁开销",
  commute: "全年通勤用时",
  time: "全年工作与通勤用时",
};
export type Metric = keyof typeof linkedMetrics;
export type ScaleChoice = {
  id: string;
  metric: Metric;
  bad: number;
  good: number;
};

// A conversion always uses a single unit and one explicit pair of endpoints across options.
export function scoreTerms(i: Input, careers: Career[], choice: ScaleChoice) {
  const { id, metric, bad, good } = choice;
  const current = i.criteria.find((c) => c.id === id);
  if (
    !current ||
    good === bad ||
    ![good, bad].every((n) => known(n) && Math.abs(n) <= 1e12)
  )
    throw Error("请提供两个不同的有效端点。");
  const isTime = metric === "time" || metric === "commute";
  const unit = isTime ? "小时" : careers[0]?.currency;
  if (!unit || (!isTime && careers.some((c) => c.currency !== unit)))
    throw Error("请先确认各个方案的金额币种一致。");
  if (careers.length !== i.options.length) throw Error("请确认各方案的条款。");
  const title = linkedMetrics[metric];
  const anchors =
    title +
    "（" +
    unit +
    "）按 " +
    bad +
    " 计 0 分，" +
    good +
    " 计 100 分，中间线性换算";
  const ratings = Object.fromEntries(
    i.options.map((o, n) => {
      const raw = projection(careers[n])[metric];
      if (!known(raw)) throw Error(o.name + "的" + title + "尚未填全。");
      const value = scaleValue(raw, bad, good);
      return [
        o.id,
        {
          value,
          min: value,
          max: value,
          basis: "条款试算 · " + title + " " + raw + " " + unit,
          confirmed: true,
        },
      ];
    }),
  );
  return { ...current, anchors, ratings };
}

export function adoptTerms(
  i: Input,
  careers: Career[],
  linked?: Input["criteria"][number],
) {
  for (const [n, o] of i.options.entries()) {
    const previous = o.career;
    if (
      !previous &&
      !Object.values(careers[n]).some((value) => value !== undefined)
    )
      continue;
    if (
      previous &&
      Object.entries({ ...previous, ...careers[n] }).every(
        ([key]) =>
          previous[key as keyof Career] === careers[n][key as keyof Career],
      )
    )
      continue;
    o.career = careers[n];
    if (!previous) continue;
    const before = projection(previous),
      after = projection(o.career);
    for (const c of i.criteria) {
      const r = c.ratings[o.id];
      for (const key of Object.keys(linkedMetrics) as Metric[]) {
        if (!r.basis.startsWith("条款试算 · " + linkedMetrics[key] + " "))
          continue;
        if (
          before[key] !== after[key] ||
          (key !== "time" &&
            key !== "commute" &&
            previous.currency !== o.career.currency)
        )
          r.confirmed = false;
      }
    }
  }
  if (linked)
    i.criteria = i.criteria.map((c) => (c.id === linked.id ? linked : c));
}
