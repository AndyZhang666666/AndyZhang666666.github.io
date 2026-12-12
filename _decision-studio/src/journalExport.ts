import type { Doc } from "./domain.ts";
import { optionName, positionName, results } from "./journal.ts";

export type Sharing = {
  names: boolean;
  money: boolean;
  sources: boolean;
  aliases: string[];
};
export function sharingDefaults(d: Doc): Sharing {
  return {
    names: false,
    money: false,
    sources: false,
    aliases: d.input.options.map(
      (_, j) => "选项 " + String.fromCharCode(65 + j),
    ),
  };
}

export function redactMoney(text: string) {
  return text.replace(
    /(?:(?:月薪|年薪|底薪|工资|总包|年包|薪资|薪酬|到手|税前|税后|年终奖|奖金|补贴|补助|房租|租金|租房|薪水)\s*(?:是|为|约|大约|[:：])?\s*|(?:[¥￥$€£]|人民币|美元|港币|USD|RMB|CNY|HKD|EUR)\s*)\d[\d,，.]{0,23}(?:\s*[-–—~至到]\s*\d[\d,，.]*)?\s*(?:万|千|[kw]|元|人民币|美元|港币)?|\d[\d,，.]{0,23}(?:\s*[-–—~至到]\s*\d[\d,，.]*)?\s*(?:万元|万|千元|千|元|[kw](?![a-z])|人民币|美元|港币|USD|RMB|CNY|HKD|EUR|薪)/gi,
    "[金额已隐藏]",
  );
}
export function readout(d: Doc, share: Sharing) {
  const i = d.input,
    s = d.stance;
  const aliases = i.options
    .map((o, index) => ({
      name: o.name,
      alias:
        share.aliases[index]?.trim() ||
        "选项 " + String.fromCharCode(65 + index),
    }))
    .filter((o) => o.name)
    .sort((a, b) => b.name.length - a.name.length);
  const lines = [
    i.question || "我的决策手记",
    (d.mode === "demo" ? "示例演示" : "个人手记") +
      "  /  第 " +
      (d.history.length + 1) +
      " 版" +
      (i.deadline ? "  /  截止 " + i.deadline : ""),
    "",
    "立场  ·  " + positionName(i, s?.choice),
    s?.reason && "主要理由　" + s.reason,
    s?.cost && "愿意承担　" + s.cost,
    s?.change && "改变条件　" + s.change,
    i.doubt && "关键未知　" + i.doubt,
    "",
    "比较  ·  当前尺度下的结果",
    ...results(i).map((r) => r.name + "　" + r.text),
    ...i.hard.map(
      (h) =>
        h.label +
        "　" +
        i.options.map((o) => o.name + " " + h.states[o.id]).join(" / "),
    ),
    ...(s
      ? [
          "",
          "行动  ·  下一步",
          ...s.actions.flatMap((a, j) => [
            j +
              1 +
              ". " +
              [a.optionId && optionName(i, a.optionId), a.status, a.who, a.date]
                .filter(Boolean)
                .join(" / ") +
              "　" +
              a.question,
            a.change && "判断条件　" + a.change,
            share.sources && a.evidence && "记录　" + a.evidence,
          ]),
        ]
      : []),
    ...(share.sources && i.facts.length
      ? [
          "",
          "依据  ·  来源与摘录",
          ...i.facts.map(
            (f) =>
              [
                optionName(i, f.option),
                f.kind,
                !f.confirmed && "未确认",
                f.source,
                f.page && "第 " + f.page + " 页",
              ]
                .filter(Boolean)
                .join(" / ") +
              "　" +
              f.text,
          ),
        ]
      : []),
  ];
  let text = lines
    .filter((line) => typeof line === "string")
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
  if (!share.names && aliases.length) {
    const match = new RegExp(
      aliases.map((o) => o.name.replace(/[.*+?^$()|[\]\\]/g, "\\$&")).join("|"),
      "gu",
    );
    text = text.replace(match, (m) => aliases.find((o) => o.name === m)!.alias);
  }
  return share.money ? text : redactMoney(text);
}
