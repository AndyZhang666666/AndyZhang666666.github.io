import type { Fact } from "./domain.ts";
const markers: [string, RegExp][] = [
  ["试用期", /试用|转正|probation/i],
  ["签字费", /签字费|签约金|sign(?:ing)?[- ]on/i],
  ["奖金", /年终|奖金|绩效|提成|bonus/i],
  ["股权", /期权|股权|股票|equity|rsu/i],
  ["补贴", /津贴|补助|报销|补贴|allowance/i],
  ["固定薪资", /薪|底薪|工资|报酬|固定收入|salary|base\s*pay/i],
  ["到岗方式", /到岗|远程|居家|坐班|办公天数|hybrid|remote|office days/i],
  ["通勤", /通勤|班车|commute/i],
  ["工作地点", /工作地点|办公地点|工作城市|工作地址|location/i],
  ["工作时间", /工时|加班|轮值|值班|上下班|双休|overtime|working hours/i],
  ["休假", /年假|调休|休假|holiday|vacation/i],
  ["汇报关系", /汇报|直属|上级|report[s]? to/i],
  ["职责", /职责|负责|职级|岗位内容|responsibilit/i],
  ["团队与成长", /团队|导师|带教|晋升|team|mentor/i],
  ["入职时间", /报到|入职日|入职时间|到职|start date/i],
  ["答复期限", /回复|答复|截止|签约期限|deadline|respond by/i],
];
export const terms = markers.map(([label]) => label);
export function guessTerm(text: string) {
  return (
    markers.find(([, pattern]) =>
      pattern.test(
        text.replace(/([\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g, "$1"),
      ),
    )?.[0] ?? ""
  );
}
// A local aid for reviewing multi-clause offer letters. Every suggestion is
// still a literal selection and remains unconfirmed until the user accepts it.
export function clauses(text: string) {
  const pieces = text
    .split(/\r?\n|[；;]|(?<=。)/)
    .map((s) => s.trim())
    .filter(Boolean);
  return pieces.map((text) => ({ text, term: guessTerm(text) }));
}
export function possibleConflicts(facts: Fact[]) {
  const groups = new Map<string, Fact[]>();
  for (const fact of facts) {
    if (
      !fact.confirmed ||
      !fact.term ||
      !fact.text.trim() ||
      fact.kind === "未知" ||
      fact.kind === "假设"
    )
      continue;
    const key = JSON.stringify([fact.option, fact.term]);
    const group = groups.get(key) ?? [];
    if (
      !group.some(
        (other) =>
          other.text.replace(/\s/g, "") === fact.text.replace(/\s/g, ""),
      )
    )
      group.push(fact);
    groups.set(key, group);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}
