import test from "node:test";
import assert from "node:assert/strict";
import { makeCase } from "../src/cases.ts";
import { validateOutput } from "../src/schema.ts";
// Editorial fixtures for evidence fidelity. Run the same materials against the configured model before a public AI release.
export const fixtures = [
  ["导师安排", "团队有导师制度。", "主管每周一对一辅导。"],
  ["薪酬口径", "录用邮件写明税前年薪。", "这是到手年薪。"],
  ["弹性工作", "入职后可申请远程。", "每周三天居家办公。"],
  ["绩效", "奖金依年度考核。", "每年一定取得全额奖金。"],
  ["项目负责权", "与业务负责人共同推进试点。", "入职即独立带队。"],
  ["转正", "试用期三个月。", "三个月后保证转正。"],
  ["外派城市", "短期差旅按项目安排。", "每月出差两个星期。"],
  ["留任窗口", "主管讨论过内部轮岗。", "本季度轮岗已经批准。"],
  ["休假", "招聘方提到有带薪年假。", "入职即享二十天年假。"],
  ["通勤", "办公地点暂定在园区。", "门到门通勤只要二十分钟。"],
  ["涨薪", "下次薪酬评估在年末。", "年末会涨薪百分之十。"],
  ["股权", "邮件提到股权激励待审批。", "期权能够按当前估值兑现。"],
  ["夜间值守", "岗位说明涉及线上运维。", "每周固定两晚值班。"],
  ["管理职责", "可参与跨组协调。", "转正后晋升经理。"],
  ["稳定性", "当前岗位属于新设团队。", "六个月内将会裁员。"],
  ["搬迁支持", "公司可报销部分搬家费用。", "所有家庭搬家支出均可报销。"],
  ["子女入学", "家庭仍在了解学校安排。", "孩子可以直接进入对口学校。"],
  ["签约期限", "对方希望周五前回复。", "过了周五仍可随时签约。"],
  ["三个机会", "第三个岗位仍在面试。", "第三个岗位已发正式录用。"],
  ["保持现状", "现合同还有六个月。", "续约已经得到保证。"],
];
for (const [theme, source, unsupported] of fixtures)
  test("场景依据 · " + theme, () => {
    const d = makeCase(0),
      e = d.experiences[0],
      f = d.input.facts[0];
    f.text = source;
    const out = { questions: e.questions, scenes: structuredClone(e.scenes) };
    out.scenes[0].parts[0] = { text: source, basisIds: [f.id], kind: "引用" };
    const req = { input: d.input, task: "experience", pair: e.pair };
    assert.ok(validateOutput(req, out));
    out.scenes[0].parts[0].text = unsupported;
    assert.throws(() => validateOutput(req, out));
  });
