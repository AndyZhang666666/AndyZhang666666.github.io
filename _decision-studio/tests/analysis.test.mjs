import { test } from "node:test";
import assert from "node:assert/strict";
import {
  adoptTerms,
  scoreTerms,
  careerSchema,
  projection,
  matchMonthly,
  weightTrial,
  weightLines,
  leadChanges,
  impactRange,
  valueAt,
  ranking,
  topQuestions,
  careerCriteria,
} from "../src/career.ts";
import { empty, edit, compute, uid, addOption, rating } from "../src/domain.ts";
import { inputSchema } from "../src/schema.ts";

const job = {
  currency: "CNY",
  monthly: 18000,
  months: 13,
  allowance: 500,
  bonusLow: 0,
  bonusBase: 6000,
  bonusHigh: 12000,
  signing: 8000,
  netMonthly: 14500,
  rent: 5500,
  transport: 700,
  food: 1700,
  other: 900,
  relocation: 4000,
  weeks: 48,
  workDays: 5,
  hours: 8,
  days: 3,
  commute: 45,
  equity: "归属待核实",
  weekends: 1,
};

function example() {
  const d = empty();
  for (let n = 0; n < 2; n++) {
    const c = d.input.criteria[n];
    c.anchors = "0 至 100 分";
    c.weight = [60, 40][n];
    c.confirmed = true;
    for (let m = 0; m < 2; m++) {
      const v = [
        [90, 60],
        [40, 90],
      ][n][m];
      c.ratings[d.input.options[m].id] = {
        value: v,
        min: v,
        max: v,
        basis: "试算",
        confirmed: true,
      };
    }
  }
  return d;
}

test("年度现金、生活开销、结余与时间按不同口径计算", () => {
  assert.deepEqual(projection(job), {
    base: 234000,
    fixed: 240000,
    bonus: 6000,
    recurring: 246000,
    first: 254000,
    living: 8800,
    remainder: 5700,
    annualSpend: 105600,
    firstSpend: 109600,
    commute: 216,
    work: 1920,
    time: 2136,
    lower: 240000,
    upper: 252000,
  });
  assert.equal(projection(job, "bonusLow").first, 248000);
  assert.equal(projection(job, "bonusHigh").first, 260000);
  assert.equal(projection({ ...job, days: 1 }).commute, 72);
  assert.equal(projection({ ...job, weekends: 3 }).work, 1920);
  assert.equal(projection({ ...job, netMonthly: 7800 }).remainder, -1000);
});

test("未知金额和时间不代入默认值，明确为零可以计算", () => {
  const pay = projection({ monthly: 20000, months: 12 });
  assert.equal(pay.base, 240000);
  for (const k of [
    "fixed",
    "first",
    "recurring",
    "living",
    "time",
    "upper",
    "remainder",
  ])
    assert.equal(pay[k], undefined);
  assert.equal(
    projection({ monthly: 20000, months: 12, allowance: 0 }).fixed,
    240000,
  );
  assert.equal(projection({ days: 0 }).commute, 0);
  assert.equal(projection({ commute: 0 }).commute, 0);
  assert.equal(projection({ ...job, commute: undefined }).time, undefined);
  assert.equal(projection({ ...job, other: undefined }).living, undefined);
  assert.equal(projection({ ...job, bonusBase: undefined }).first, undefined);
});

test("职业信息导入校验覆盖三档顺序、字段限制和每日到岗边界", () => {
  assert.ok(careerSchema.safeParse(job).success);
  assert.ok(careerSchema.safeParse({}).success);
  for (const changes of [
    { currency: "人民币" },
    { months: 0 },
    { days: 6 },
    { weeks: 54 },
    { commute: -1 },
    { monthly: Infinity },
    { bonusBase: -1 },
    { bonusBase: 12500 },
    { bonusLow: 1, bonusBase: undefined, bonusHigh: 0 },
    { unsupported: "value" },
  ]) {
    assert.equal(
      careerSchema.safeParse({ ...job, ...changes }).success,
      false,
      JSON.stringify(changes),
    );
  }
  const { input } = example();
  input.options[0].career = { ...job };
  assert.deepEqual(inputSchema.parse(input), input);
});

test("持平月薪仅比较同币种的固定收入，向上取整到分", () => {
  const offer = { currency: "CNY", months: 13, allowance: 0 };
  const salary = matchMonthly(offer, job);
  assert.equal(salary, 18461.54);
  assert.ok(
    projection({ ...offer, monthly: salary }).fixed >= projection(job).fixed,
  );
  assert.ok(
    projection({ ...offer, monthly: salary - 0.01 }).fixed <
      projection(job).fixed,
  );
  assert.equal(matchMonthly({ ...offer, allowance: 20000 }, job), 0);
  assert.equal(matchMonthly({ ...offer, currency: "HKD" }, job), undefined);
  assert.equal(matchMonthly({ ...offer, months: undefined }, job), undefined);
  assert.equal(
    matchMonthly({ ...offer, allowance: undefined }, job),
    undefined,
  );
  assert.equal(matchMonthly({}, {}), undefined);
});

test("从 0 到 100 的连续拖动不改原稿，采用一次只生成一个版本", () => {
  const d = example(),
    original = structuredClone(d),
    id = d.input.criteria[0].id;
  const lines = weightLines(d.input, id);
  for (let p = 0; p <= 100; p++) {
    const trial = weightTrial(d.input, id, p);
    const results = compute(trial);
    assert.equal(trial.criteria[0].weight, p);
    assert.equal(trial.criteria[1].weight, 100 - p);
    for (const line of lines)
      assert.ok(
        Math.abs(results.rows[line.index].low - valueAt(line, p)) < 1e-8,
      );
  }
  assert.deepEqual(d, original);
  const preview = weightTrial(d.input, id, 62.5);
  assert.equal(ranking(compute(preview)), "当前评分并列");
  const accepted = edit(
    d,
    (i) => {
      i.criteria = preview.criteria;
    },
    "采用试算",
  );
  assert.equal(accepted.history.length, 1);
  assert.deepEqual(accepted.history[0].input, original.input);
  assert.deepEqual(accepted.input, preview);
  assert.deepEqual(leadChanges(lines), [62.5]);
  assert.throws(() => weightTrial(d.input, id, NaN));
  assert.throws(() => weightTrial(d.input, id, -1));
  assert.throws(() => weightTrial(d.input, "unknown", 50));
});

test("三方案只标出领先关系改变的交点，保留小于一个百分点的区段", () => {
  const lines = [
    { from: 100, to: 0 },
    { from: 0, to: 100 },
    { from: 50.1, to: 50.1 },
  ];
  assert.deepEqual(leadChanges(lines), [49.9, 50.1]);
  assert.deepEqual(
    leadChanges([
      { from: 0, to: 90 },
      { from: 0, to: 90 },
    ]),
    [],
  );
  assert.deepEqual(
    leadChanges([
      { from: 40, to: 40 },
      { from: 40, to: 60 },
    ]),
    [0],
  );
  assert.deepEqual(leadChanges([...lines, { from: 100, to: 100 }]), [0, 100]);
});

test("未知项分差按上下界组合，必要条件优先，排除已淘汰项", () => {
  const { input: i } = example();
  addOption(i);
  const [a, b, c] = i.options;
  const [growth, life] = i.criteria;
  growth.label = careerCriteria[0].label;
  growth.ratings[a.id] = {
    ...rating(),
    min: 40,
    max: 80,
    basis: "边界",
    confirmed: true,
  };
  life.ratings[b.id] = rating();
  i.hard.push({
    id: uid(),
    label: "接受通勤",
    states: { [a.id]: "通过", [b.id]: "未知", [c.id]: "不通过" },
  });
  const s = compute(i);
  assert.equal(ranking(s), "先核实条件，再比较可行方案");
  assert.deepEqual(impactRange(s.rows[0].parts[0], s.rows[1].parts[0]), {
    low: -12,
    high: 12,
  });
  const gaps = topQuestions(i, s);
  assert.deepEqual(
    gaps.map((q) => q.impact),
    [null, 40, 24],
  );
  assert.equal(gaps[0].optionId, b.id);
  assert.equal(gaps[0].target, i.hard[0].id);
  assert.equal(gaps[2].question, careerCriteria[0].question);
  assert.ok(gaps.every((q) => q.optionId !== c.id));
  assert.ok(weightLines(i, growth.id).length === 0);
});

test("自选条款指标换分前不改原稿，采用后收入变动使关联分数退回待确认", () => {
  const d = example();
  d.input.hard.push({
    id: uid(),
    label: "通勤",
    states: Object.fromEntries(
      d.input.options.map((o, n) => [o.id, n ? "不通过" : "通过"]),
    ),
  });
  const original = structuredClone(d);
  const options = [job, { ...job, monthly: 20000 }];
  const choice = {
    id: d.input.criteria[0].id,
    metric: "fixed",
    bad: 200000,
    good: 300000,
  };
  const converted = scoreTerms(d.input, options, choice);
  const [a, b] = d.input.options;
  assert.equal(converted.ratings[a.id].value, 40);
  assert.equal(converted.ratings[b.id].value, 66);
  assert.deepEqual(d, original);
  const adopted = edit(
    d,
    (input) => adoptTerms(input, options, converted),
    "按固定收入换算",
  );
  assert.equal(adopted.history.length, 1);
  assert.deepEqual(adopted.input.hard, original.input.hard);
  assert.equal(compute(adopted.input).rows[1].status, "不满足");
  const newer = edit(
    adopted,
    (input) => adoptTerms(input, [{ ...job, monthly: 22000 }, options[1]]),
    "调整工资",
  );
  assert.equal(newer.input.criteria[0].ratings[a.id].confirmed, false);
  assert.equal(newer.input.criteria[0].ratings[b.id].confirmed, true);
  assert.equal(newer.input.criteria[1].ratings[a.id].confirmed, true);
  assert.ok(inputSchema.safeParse(newer.input).success);
});

test("条款换算支持反向成本尺度，拒绝缺失项、混合币种及无效端点", () => {
  const { input } = example();
  const choice = {
    id: input.criteria[0].id,
    metric: "fixed",
    bad: 0,
    good: 10000,
  };
  const data = [job, { ...job, currency: "HKD", days: 0 }];
  assert.throws(() => scoreTerms(input, data, choice), /币种/);
  assert.throws(
    () => scoreTerms(input, [job, { currency: "CNY" }], choice),
    /填全/,
  );
  assert.throws(
    () => scoreTerms(input, [job, job], { ...choice, bad: 10000 }),
    /端点/,
  );
  const converted = scoreTerms(input, data, {
    ...choice,
    metric: "commute",
    bad: 432,
    good: 0,
  });
  assert.equal(converted.ratings[input.options[0].id].value, 50);
  assert.equal(converted.ratings[input.options[1].id].value, 100);
});
