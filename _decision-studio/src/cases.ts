import { stories } from "./stories.ts";
import { empty, uid, sceneKey, edit, stance, blankAction } from "./domain.ts";
import type { Doc, Experience, Sentence, Hard } from "./domain.ts";
export const cases = [
  {
    slug: "offer",
    short: "两份 Offer",
    title: "年薪相差 2.4 万，你会接哪份 Offer？",
    mark: "2.4 万",
    lead: "周五前要回复。先凭直觉选，再看主管的回信会不会让你改主意。",
    names: ["成熟业务团队", "新业务团队"],
    salaries: [26000, 24000],
    cities: ["上海", "上海"],
    facts: [
      "独立负责会员模块，决定模块内的产品需求。",
      "参与从 0 到 1 的新产品，有机会独立负责。",
    ],
    details: [
      ["职责", "优化现有的会员产品", "从零开始做一款新产品"],
      ["决策权", "会员模块的需求由你定", "新产品主导权待确认"],
      ["协作", "固定的设计、研发搭档", "与其他项目共享研发"],
    ],
    cost: ["工作集中在一个成熟模块", "每月少拿 2,000 元，且要协调共享资源"],
    who: "未来主管",
    target: 1,
    condition: "前三个月，能独立决定自己负责的产品方向",
    doubt: "入职前三个月，产品方向由谁决定？",
    replies: [
      "前三个月你会负责用户研究和需求方案，产品方向由我决定。第四个月我们再评估独立负责的范围。",
      "入职第一周就由你负责新产品方向，你可以直接排需求优先级，我只确认预算。",
      "我们鼓励每位同事主动承担责任。具体怎么分工，入职后一起讨论。",
    ],
    impact: [
      "前三个月由主管定方向。第四个月只有评估安排，尚未承诺交接。",
      "方向和需求优先级由你决定。预算仍需主管确认。",
      "答复表达了团队态度，谁有决定权仍然不清楚。",
    ],
    next: [
      "第四个月按哪些标准交接？能否写进试用期目标？",
      "哪些决策仍需要您批准？可以在职责说明里注明吗？",
      "如果产品方向有分歧，最后由谁拍板？",
    ],
    change: "如果能书面确认独立负责的时间与范围，我会重新评估薪资差。",
    criteria: ["固定收入", "负责范围"],
    anchors: [
      "税前年薪 24 万计 0 分，32 万计 100 分，线性换算",
      "只协助执行 0，提方案由主管决定 20，独立管模块 40，独立带产品 90，兼管预算 100",
    ],
    weights: [60, 40],
    scores: [
      [90, 60],
      [40, 90],
    ],
    changes: [20, 90, null],
    day: [
      "评审会上，你决定把会员续费流程的改版排在最前。",
      "你拿着首批用户的访谈记录，准备讨论产品方向。",
    ],
    scene: [
      "方案交给主管拍板，你回去补充用户证据。",
      "你敲定第一版的需求范围，开始协调开发时间。",
      "优先级有争议，会上仍要先弄清谁能拍板。",
    ],
    commute: [35, 50],
    rent: [4200, 4200],
    net: [20900, 19400],
  },
  {
    slug: "stay",
    short: "留任或跳槽",
    title: "再等一个季度，值得留下来吗？",
    mark: "一个季度",
    lead: "你想转做策略。主管说有新项目，另一支团队已经发来邀请，你会怎么选？",
    names: ["留在原团队", "加入新团队"],
    salaries: [22000, 23000],
    cities: ["杭州", "杭州"],
    facts: [
      "主管提过策略项目，立项日期还没有确定。",
      "岗位说明写明本季度接手定价策略。",
    ],
    details: [
      ["项目", "等策略项目获批", "本季度接手定价策略"],
      ["团队", "与熟悉的同事继续合作", "需要重新建立协作关系"],
      ["交接", "现有运营职责照常", "入职第一周安排交接"],
    ],
    cost: ["可能再做一季日常运营", "离开熟悉的合作伙伴"],
    who: "现任负责人",
    target: 0,
    condition: "本季度就能接手策略工作",
    doubt: "新策略项目获批了吗，本季度能由我负责吗？",
    replies: [
      "这个季度没有批下来。下个季度你也先做运营，我们半年后再谈。",
      "项目已批准，周一交接运营工作，这个季度由你负责策略试点。",
      "预算还在讨论。有机会的话，我会优先考虑你。",
    ],
    impact: [
      "本季度没有策略项目，下季度仍做运营。",
      "试点已获批，负责人和交接时间都明确了。",
      "优先考虑还缺少立项日期和负责人确认。",
    ],
    next: [
      "这半年能否先参与一个已立项的策略项目？",
      "试点有哪些交付目标和可调配人手？",
      "何时能确认预算与负责人？能否在答复期限前告诉我？",
    ],
    change: "如果本季度有明确的策略职责和交接日，我会重新考虑留任。",
    criteria: ["协作熟悉度", "转岗进度"],
    anchors: [
      "没有合作经历 0，少量接触 30，固定搭档 100",
      "半年内无计划 0，季度内接手 80，已主导 100",
    ],
    weights: [35, 65],
    scores: [
      [95, 30],
      [80, 80],
    ],
    changes: [0, 80, null],
    day: [
      "例会上，你和老同事核对上周运营数据。",
      "你第一次向销售团队解释新的定价方案。",
    ],
    scene: [
      "本周仍要排运营活动，策略试点还要等。",
      "你交接完活动排期，开始写试点计划。",
      "会后，你还得去问有没有试点名额。",
    ],
    commute: [25, 45],
    rent: [3200, 3200],
    net: [18000, 18700],
  },
  {
    slug: "city",
    short: "跨城工作",
    title: "多拿 6 万，值得换一座城市吗？",
    mark: "6 万",
    lead: "你想在工作日也有时间陪家人。外地的岗位更合心意，但远程安排还没谈定。",
    names: ["留在杭州", "搬去上海"],
    salaries: [20000, 25000],
    cities: ["杭州", "上海"],
    facts: [
      "家人在杭州，下班后步行二十分钟可以到家人住处。",
      "工作地点在上海，招聘时提到可申请远程。",
    ],
    details: [
      ["工作", "跟进已有客户", "负责新市场拓展"],
      ["陪伴", "工作日能和家人吃饭", "取决于每周到岗天数"],
      ["居住", "可以继续住现在的房子", "需要租房和跨城往返"],
    ],
    cost: ["放弃新市场的工作内容", "搬家并安排两地往返"],
    who: "招聘负责人",
    target: 1,
    condition: "试用期每周至少两天能在杭州工作",
    doubt: "试用期每周能固定两天在杭州办公吗？",
    replies: [
      "试用期每周五天都需要在上海到岗。转正以后可以申请一天远程办公。",
      "试用期开始就可以固定周一和周五在杭州办公，其余三天在上海。",
      "团队可以申请灵活办公，具体天数由业务负责人安排。",
    ],
    impact: [
      "试用期每周五天都在上海。转正后可申请的一天也未获批。",
      "每周有两个固定工作日可以在杭州。",
      "能申请，实际批准的天数仍然未知。",
    ],
    next: [
      "试用期是否有交通补贴或集中到岗的安排？",
      "能否书面确认试用期的固定远程日？",
      "签约前能否请业务负责人确认每周到岗天数？",
    ],
    change: "如果试用期能固定两天在杭州工作，我愿意重算往返成本。",
    criteria: ["岗位兴趣", "工作日在杭天数"],
    anchors: [
      "不想从事 0，愿意继续 50，最想做的岗位 100",
      "每个在杭州工作的工作日计 20 分，五天 100 分",
    ],
    weights: [65, 35],
    scores: [
      [50, 95],
      [100, 40],
    ],
    changes: [0, 40, null],
    day: [
      "下班后，你步行去和家人吃晚饭。",
      "周五，你和上海团队对齐新客户拜访计划。",
    ],
    scene: [
      "会后还要赶回杭州的车，周一清早再回来。",
      "今天在杭州远程参会，结束后能和家人散步。",
      "下周的车票还不能定，你在等排班。",
    ],
    commute: [25, 55],
    rent: [3000, 5000],
    net: [16500, 20200],
  },
];
export const modes = ["必须满足", "是加分项", "还没想好"];
export const branches = ["收到的答复", "换个结果", "仍不明确"];
export function makeCase(n: number): Doc {
  const d = empty(),
    c = cases[n],
    i = d.input;
  d.mode = "demo";
  d.sample = n;
  i.question = c.title;
  i.doubt = c.doubt;
  i.options.forEach((o, k) => {
    o.name = c.names[k];
    o.detail = c.details.map((row) => row[0] + " · " + row[k + 1]).join("\n");
    o.career = {
      currency: "CNY",
      city: c.cities[k],
      monthly: c.salaries[k],
      months: 12,
      allowance: 0,
      bonusLow: 0,
      bonusBase: 12000,
      bonusHigh: 24000,
      bonusTerms: "演练假设，奖金不保证",
      signing: 0,
      relocation: n === 2 && k ? 5000 : 0,
      rent: c.rent[k],
      food: 2000,
      transport: n === 2 && k ? 1800 : 500,
      other: 1000,
      netMonthly: c.net[k],
      workDays: 5,
      hours: 8,
      weeks: 48,
      commute: c.commute[k],
      weekends: 0,
      responsibility: c.facts[k],
    };
    if (n !== 2 || !k) o.career.days = 5;
    i.facts.push({
      id: uid(),
      option: o.id,
      text: c.facts[k],
      source: "虚构案例 · 岗位说明",
      page: 0,
      kind: "陈述",
      confirmed: true,
    });
  });
  d.answers.targetOptionId = i.options[c.target].id;
  i.criteria.forEach((v, j) => {
    v.label = c.criteria[j];
    v.weight = c.weights[j];
    v.anchors = c.anchors[j];
    v.confirmed = true;
    i.options.forEach((o, k) => {
      const value = c.scores[j][k];
      v.ratings[o.id] = {
        value,
        min: value,
        max: value,
        basis:
          j === 1 && k === c.target
            ? "演练开始时，假定口头机会兑现"
            : "案例人物按标尺估计",
        confirmed: true,
      };
    });
  });
  d.experiences = [sampleExperience(d)];
  return d;
}
export function sampleExperience(d: Doc): Experience {
  const pair = d.input.options.slice(0, 2).map((o) => o.id),
    c = cases[d.sample];
  return {
    pair,
    key: sceneKey(d.input, pair),
    source: d.rev,
    questions: [
      "你愿意为「" + c.names[0] + "」承担「" + c.cost[0] + "」吗？",
      "你能接受「" + c.names[1] + "」带来的代价「" + c.cost[1] + "」吗？",
      "如果今天还拿不到答复，你愿意推迟决定吗？",
    ],
    scenes: pair.map((id, j) => {
      const f = d.input.facts.filter((f) => f.option === id).at(-1)!;
      const story = stories[d.sample][j];
      const parts: Sentence[] = [
        { text: f.text, basisIds: [f.id], kind: "引用" },
        ...[
          c.day[j] +
            (j === c.target && d.revealed
              ? c.scene[Number(d.answers.branch)]
              : "") +
            story[0],
          story[1],
          story[2],
        ].map((text) => ({
          text,
          basisIds: d.input.facts
            .filter((x) => x.option === id)
            .map((x) => x.id),
          kind: "假设" as const,
        })),
      ];
      return { optionId: id, parts };
    }),
  };
}
export function applyReply(base: Doc, mode: number, b: number): Doc {
  const c = cases[base.sample],
    id = base.answers.targetOptionId;
  if (
    !c ||
    base.revealed ||
    !base.input.options.some((o) => o.id === id) ||
    !c.replies[b] ||
    !modes[mode]
  )
    throw Error("请重新开始这次演练");
  const initial = {
    ...stance(base),
    choice: base.answers.initial || "先核实",
    reason: "看到答复前的直觉",
    change: c.change,
  };
  initial.actions[0].who = c.who;
  initial.actions[0].optionId = id;
  const f = uid(),
    h = uid();
  const d = edit(
    { ...base, stance: initial },
    (i) => {
      i.facts.push({
        id: f,
        option: id,
        text: c.replies[b],
        kind: "摘录",
        source: "虚构答复 · " + c.who,
        page: 0,
        confirmed: true,
      });
      if (mode === 0) {
        const states: Hard["states"] = {};
        for (const o of i.options)
          states[o.id] =
            o.id === id
              ? b === 2
                ? "未知"
                : b === 0
                  ? "不通过"
                  : "通过"
              : "通过";
        i.hard.push({ id: h, label: c.condition, states });
      }
      const v = c.changes[b];
      i.criteria[1].ratings[id] = {
        value: v,
        min: v ?? 0,
        max: v ?? 100,
        basis: v === null ? "未获得明确答复" : "按示例标尺和新答复换算",
        confirmed: v !== null,
        factId: f,
      };
      if (base.sample === 2 && b !== 2)
        i.options[c.target].career!.days = b === 0 ? 5 : 3;
    },
    c.who + "给出答复",
  );
  d.revealed = true;
  d.answers = { ...d.answers, mode: String(mode), branch: String(b) };
  d.experiences = [...base.experiences, sampleExperience(d)];
  const action = {
    ...blankAction(d),
    optionId: id,
    who: c.who,
    question: c.next[b],
    target: mode === 0 ? h : "doubt",
    change: c.change,
  };
  d.draft = { ...stance(d), actions: [action], change: c.change };
  return d;
}
