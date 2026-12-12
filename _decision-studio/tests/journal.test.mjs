import assert from "node:assert/strict";
import test from "node:test";
import { empty, stance, uid } from "../src/domain.ts";
import {
  diff,
  evidenceDraft,
  results,
  roles,
  script,
  verify,
} from "../src/journal.ts";
import { readout, sharingDefaults, redactMoney } from "../src/journalExport.ts";
import { readDoc } from "../src/schema.ts";

function sample() {
  const d = empty(),
    i = d.input;
  const [a, b] = i.options;
  a.name = "甲公司";
  b.name = "甲公司北京";
  i.question = "要不要去甲公司北京？";
  i.doubt = "每周到岗几天？";
  const h = {
    id: uid(),
    label: "允许远程",
    states: { [a.id]: "未知", [b.id]: "通过" },
  };
  i.hard.push(h);
  const fact = {
    id: uid(),
    option: a.id,
    kind: "未知",
    text: "具体频率",
    source: "原始来源",
    page: 1,
    confirmed: false,
  };
  i.facts.push(fact);
  d.stance = stance(d);
  d.stance.cost = "税前 30,000 元，租金 7千";
  d.stance.choice = a.id;
  const task = d.stance.actions[0];
  task.optionId = a.id;
  task.target = h.id;
  const v = {
    ...evidenceDraft(d, task),
    answer: "主管答复每周三天",
    source: "主管",
    value: "通过",
  };
  return { d, i, a, b, h, fact, task, v };
}

test("预览条件变更只更新明确指定的选项，保留行动、旧版与历史材料", () => {
  const { d, a, b, h, task, v } = sample();
  d.answers["verification/" + task.id + "/answer"] = v.answer;
  const before = structuredClone(d);
  const next = verify(d, task.id, v);
  assert.deepEqual(d, before);
  assert.equal(next.input.hard[0].states[a.id], "通过");
  assert.equal(next.input.hard[0].states[b.id], h.states[b.id]);
  assert.equal(next.input.facts.at(-1).option, a.id);
  assert.equal(next.stance.actions[0].status, "已完成");
  assert.equal(next.stance.actions[0].evidence, v.answer);
  assert.equal(next.history[0].stance.actions[0].status, "待办");
  assert.equal(next.draft, undefined);
  assert.equal(next.answers["verification/" + task.id + "/answer"], undefined);
  assert.notEqual(next.rev, d.rev);
  assert.equal(next.history[0].id, d.rev);
  assert.notDeepEqual(results(d.input), results(next.input));
  assert.ok(diff(d, next).some((line) => line.includes("未知 → 通过")));
  assert.equal(readDoc(next).rev, next.rev);
});

test("维度新评分必须来自本次回答，0 分有效，其他评分保持原值", () => {
  const { d, a, b, task, v } = sample();
  const criterion = d.input.criteria[0];
  const query = { ...v, target: criterion.id, value: "0" };
  for (const value of ["", "-1", "100.5", "NaN"])
    assert.throws(() => verify(d, task.id, { ...query, value }));
  assert.throws(() => verify(d, task.id, { ...query, optionId: "" }));
  const next = readDoc(verify(d, task.id, query));
  const now = next.input.criteria[0];
  assert.equal(now.ratings[a.id].value, 0);
  assert.equal(now.ratings[a.id].factId, next.input.facts.at(-1).id);
  assert.equal(now.ratings[a.id].basis, v.answer);
  assert.deepEqual(now.ratings[b.id], criterion.ratings[b.id]);
});

test("关键未知与事实的更改区分解决原问题、仅追加证据和错选对象", () => {
  const { d, i, fact, b, task, v } = sample();
  assert.throws(() =>
    verify(d, task.id, { ...v, target: fact.id, optionId: b.id }),
  );
  const replace = readDoc(verify(d, task.id, { ...v, target: fact.id }));
  assert.equal(replace.input.facts.length, 1);
  assert.equal(replace.input.facts[0].kind, "陈述");
  assert.equal(replace.history[0].input.facts[0].kind, "未知");
  const append = readDoc(verify(d, task.id, { ...v, target: "" }));
  assert.equal(append.input.doubt, i.doubt);
  assert.equal(append.input.facts.length, 2);
  assert.deepEqual(append.input.hard, i.hard);
  const resolve = readDoc(
    verify(d, task.id, { ...v, target: "doubt", nextDoubt: "适用日期" }),
  );
  assert.equal(resolve.input.doubt, "适用日期");
  assert.throws(() => verify({ ...d, draft: d.stance }, task.id, v));
});

test("导出默认隐藏选项名、常见金额及来源，能恢复原文和独立自定义别名", () => {
  const { d } = sample();
  const defaults = sharingDefaults(d);
  const text = readout(d, defaults);
  assert.doesNotMatch(text, /甲公司|30,000|7千|原始来源/);
  assert.match(text, /要不要去选项 B/);
  const original = readout(d, {
    ...defaults,
    names: true,
    money: true,
    sources: true,
  });
  assert.match(original, /甲公司北京/);
  assert.match(original, /30,000/);
  assert.match(original, /原始来源/);
  assert.match(
    readout(d, { ...defaults, aliases: ["乙", "丙"] }),
    /要不要去丙/,
  );
  for (const value of [
    "底薪 25000",
    "1.5万",
    "￥9000",
    "18–25k",
    "20K × 14薪",
    "USD 12,345",
    "$3000",
    "30000元",
  ])
    assert.doesNotMatch(redactMoney(value), /\d/, value);
  assert.equal(redactMoney("确认日期 2026-12-12"), "确认日期 2026-12-12");
});

test("五种沟通对象的本地模板都带入问题", () => {
  const messages = roles.map((role) => script(role, "每周到岗几天？"));
  assert.equal(new Set(messages).size, 5);
  assert.ok(
    messages.every(
      (text) => text.includes("每周到岗几天？") && !text.includes("？？"),
    ),
  );
});

test("版本差异按选项比较薪资、币种、到岗、通勤和条款，区分 0 与未填写", () => {
  const { d, a, b } = sample();
  a.career = {
    monthly: 30000,
    currency: "CNY",
    city: "杭州",
    days: 5,
    commute: 45,
    bonusTerms: "保底",
    rent: 3000,
  };
  b.career = { monthly: 23000, city: "北京" };
  const updated = structuredClone(d);
  updated.input.options[0].career = {
    monthly: 32000,
    currency: "USD",
    city: "上海",
    days: 3,
    commute: 0,
    bonusTerms: "按业绩",
    allowance: 0,
  };
  updated.input.options.reverse();
  const differences = diff(d, updated);
  for (const label of [
    "税前月薪 · 30000 → 32000",
    "币种 · CNY → USD",
    "城市 · 杭州 → 上海",
    "每周到岗天数 · 5 → 3",
    "单程通勤分钟数 · 45 → 0",
    "奖金兑现条件 · 保底 → 按业绩",
    "月租 · 3000 → 未填",
    "每月固定津贴 · 未填 → 0",
  ])
    assert.ok(differences.includes("甲公司 · " + label), label);
  assert.equal(differences.length, 8);
  assert.deepEqual(diff(d, d), []);
});

test("沟通目标可切换至协商方案或延长期限", () => {
  assert.match(script(roles[0], "是否允许远程？", "协商条件"), /调整的空间/);
  assert.match(script(roles[0], "是否允许远程？", "争取考虑时间"), /回复日期/);
});
