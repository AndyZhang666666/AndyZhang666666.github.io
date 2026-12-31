# 张千羽 · 产品实验与独立工具

[打开官网](https://andyzhang666666.github.io/) · [English](README.en.md) · [GitHub 主页](https://github.com/AndyZhang666666) · [项目索引](https://github.com/AndyZhang666666/AndyZhang666666/blob/main/PROJECTS.md)

[首页精选](https://andyzhang666666.github.io/#selected)　偏爱实验室 · Eval Lab · 下一屏 · Bundle Lab

**从一个问题开始**　[工单写进去了吗](https://andyzhang666666.github.io/agent-bench/) · [哪天起借期变了](https://andyzhang666666.github.io/rag-lab/) · [盲选下一屏](https://andyzhang666666.github.io/next-screen/) · [为什么日记得了 4、1、4](https://andyzhang666666.github.io/llm-output-eval/runs/)

**刚看完一条露营攻略，为什么下一屏有三条露营？**

[改一次推荐](https://andyzhang666666.github.io/next-screen/) · [试调分发规则](https://andyzhang666666.github.io/next-screen/#policy) · [对照方法和样例](next-screen/)

点「替朋友查的」，再换一份观看历史。两个人撤掉同一条完播的加分，一个只剩一条露营，另一个还有三条。接着试着给新题材留出位置，比较同一条限制对两个人各有什么代价。使用虚构样本。

**工单提交后超时，要不要再试一次？**\
[回放响应丢失的工单](https://andyzhang666666.github.io/agent-bench/) · [Python 与 SQLite](agent-bench/backend/) · [判分逻辑](agent-bench/backend/grading.py) · [恢复反例](agent-bench/tests/test_recovery_grading.py)

两次都只加了一条跟进，只有一次查了原操作 ID。公开页回放脚本记录，保留当时的判分。在本地改掉回执编号或核查顺序，再跑一遍测试，看哪些记录会被拦下。

**借同一台显示器，为什么一次能借 14 天，一次能借 30 天？**\
[换个日期重查](https://andyzhang666666.github.io/rag-lab/) · [可信 RAG](rag-lab/) · [检索与版本判断](rag-lab/engine.mjs) · [验证记录](rag-lab/evidence/)

依次点「06 / 30」和「07 / 01」。相隔一天，显示器借期从 30 天缩短到 14 天。核对两次引用的生效时间，就能解释差异。制度为虚构示例，检索在浏览器内完成，无需密钥。

**18 条查询都能找到目标菜，为什么我还会拒绝这套排序？**\
[比较三种搜菜规则](https://andyzhang666666.github.io/studio/menu/?example=compare) · [排序实现与标注查询](studio/menu/search.mjs)

搜 `shawerma chicken wrap`，加上拼写别名，鸡肉卷排第一。再把其他卷也搜进来，按热销排序，鹰嘴豆饼卷就抢了第一。把批量对照的候选规则切到「放宽卷类，热销优先」，18 条原创标注查询里，目标菜 **18 次出现，14 次排第一**。这组数据只描述示例菜单。

**一年少拿 2.4 万元，换一次独立负责新产品的机会，值得吗？**\
[试玩决策演练室](https://andyzhang666666.github.io/decision-lab/) · [设计过程与 36 秒实录](https://andyzhang666666.github.io/decision-lab/method.html) · [源代码](https://github.com/AndyZhang666666/AndyZhang666666.github.io/tree/main/_decision-studio)

先选一份 Offer，再问未来主管「入职前三个月，产品方向由谁决定？」看看哪封回信会让你改主意。你还可以试试留任或跳槽、跨城工作。三个案例均为原创虚构，公开版在浏览器内运行，不调用在线模型。

## 同仓库的其他工具

- [首投之前](https://andyzhang666666.github.io/first-flight/) · 核对广告承诺与实付价，再看对照组，决定是否追加预算。[代码](first-flight/)
- [改一场戏](https://andyzhang666666.github.io/studio/script/) · 推迟揭晓，找出提前泄露答案的台词。[设计取舍](studio/README.md#writer-control) · [代码](studio/script/)
- [制作积分](https://andyzhang666666.github.io/studio/credits/) · 重试一个失败镜头，逐笔核对扣款和退回。[代码](studio/credits/)
- [偏爱实验室](https://andyzhang666666.github.io/tasteroom/) · 用同一份素材试排，决定哪些偏好值得保留。[代码](tasteroom/)
- [随便局](https://andyzhang666666.github.io/suibianju/) · 预演预算变化，把同意权留给成员。[代码](suibianju/)

[三个实验的导出说明](studio/) · [查看作品库的 25 项内容](https://andyzhang666666.github.io/works/#catalog)

[三份定稿简历](https://andyzhang666666.github.io/#resumes) · [按任务查看工作案例与独立作品](https://andyzhang666666.github.io/#jd)

## 独立仓库

[Eval Lab](https://github.com/AndyZhang666666/llm-output-eval)、[Filing Eval](https://github.com/AndyZhang666666/filing-eval)、[Bundle Lab](https://github.com/AndyZhang666666/bundle-lab)、[Growth](https://github.com/AndyZhang666666/growth-experiment-lab)、[Pricing](https://github.com/AndyZhang666666/pricing-model-sim)等工具在独立仓库维护。官网提供体验入口和发布文件；修改逻辑时以各独立仓库为源，避免两份实现分叉。

## 本地开发

[Agent 运行说明](agent-bench/README.md) · [RAG 运行说明](rag-lab/README.md)

官网主体为静态 HTML / CSS / JavaScript，GitHub Pages 从 `main` 发布。可使用已有的本地预览脚本：

```sh
node scripts/preview.mjs
```

个人网站主版本的内容与卡片由 `data.json` 和 `content/` 组织；`scripts/update-content.mjs` 是现有内容生成流程。涉及生成时，应先检查并行新增项目的保留逻辑，不用旧基线覆盖它们。

Agent 台和 RAG 台各有可选的本地 API，启动、数据范围、模型配置和复现命令见各模块 README。GitHub Pages 的公开页面不运行这些后端，也不会自动调用付费模型。

## 设计与修改记录

官网保留主题切换、动态背景、章节导航和学术主题图。项目卡区分工具、案例和外部链接；真实产品截图可放大，完整工具直接进入独立体验。

[CHANGELOG](CHANGELOG.md)记录实际修改；[Demo 展示设计](docs/DEMO-SHOWCASE-20261028.md)说明展示区的取舍。各模块包含 PRD、实现和验证材料。界面测试、历史输出和真实模型评测分别记录，不互相代替。

各模块与引入素材的使用权限，以对应 LICENSE 和字体声明为准。

<details>
<summary>历次发布与评审记录（以下状态以记录当时为准）</summary>

本地审阅新增三个独立作品，从三份简历可以进入剧本修订、双语菜单检索和制作积分核算。四个精选仍可自由演示，另有三条手动放映路线。[作品与审阅入口](studio/README.md)

**四Demo联合精修已发布（2026-11-13）：** 偏爱、Eval、Bundle与可信RAG完成工作区、交互及真实作品展示更新。三个仓库均已普通合并，Pages部署成功，实际HTTPS操作核对通过。本地预览保留。[发布记录与GitHub提交](docs/RELEASE-20261113.md) · [完整改动与验证范围](docs/FOUR-DEMO-CRAFT-20261112.md)。

2026-11-11 开发分支：四个工具补充引用核对、改稿复核、触达假设与场景授权对照。原公式、量表、来源权限与持久化契约保持；本轮尚未合并或部署。[本轮范围、证据和本地入口](docs/DEMO-TASK-LOOPS-20261111.md)。以下日期保留各自历史发布状态。

2026-11-09 细节打磨：RAG首屏条件、主/次预设与文件错误提示；Eval手机导航和短文稿间距；Bundle矩阵顺序与边界指标排布。原产品计算与状态契约保持，独立工具仍由各自仓库维护。[本轮范围和检查记录](docs/DEMO-LAYOUT-POLISH-20261109.md)。

2026-11-09 获批发布：四个主推为 **Eval Lab → 偏爱实验室 → Bundle Lab → 可信 RAG**。支持自己的文本复核与改稿、六构图三尺寸海报、自己的订单基线与验证计划、自己的文字资料检索及答复整理。通勤和其余作品仍在18项作品库。已接回获批的V2首屏、手机目录、主题和动效；用户已确认发布；合并、部署和线上验证分别记录在[发布记录](docs/RELEASE-FOUR-PRODUCTS-20261109.md)。[联合PRD](docs/DEMO-PRODUCT-DEPTH-PRD-20261109.md) · [实现、GitHub与验收](docs/FOUR-PRODUCT-REVIEW-20261109.md) · [本地总览说明](LOCAL-REVIEW.md)。

2026-11-09 本地待审：四精选为 **Eval → 偏爱 → Bundle → 可信RAG**；通勤继续在18项作品库。更新短互动、真实工具截图、入口与设计过程，保留官网原有风格和动效。[本批范围、生成与检查](docs/SELECTED-DEPTH-20261109.md)。此条不代表已合并或上线，以下日期记录保留原发布状态。

2026-11-07：新增鱿鱼博弈实验室，提供有限/无限规则比较、回放、模拟与十二道挑战。官网保留原 17 项作品并新增第四个德州入口，详见 [集成记录](docs/SQUID-LAB-20261107.md)。

2026-11-03：经审阅确认，整合可切换的官网投屏视图、四案例高光导航修正及偏爱实验室的任务引导、授权区分与草稿恢复。保留原开发提交；发布状态以对应 PR 和 Pages 结果为准。[本次发布范围](docs/RELEASE-20261103.md) · [投屏 PRD](docs/PRESENTATION-MODE-PRD-20261103.md)。

这里维护我的个人网站，以及与它一起发布的独立产品。工作经历、产品判断、研究主题与可运行 Demo 分开呈现；公开资料与模拟数据均在对应项目说明。

2026-11-02：已确认的个人视觉、四项产品深化和“我相信”标题修正一起发布；保留真实开发与合并历史。[发布范围与回退点](docs/RELEASE-20261102.md)。

2026-11-01 更新：精选改为 **Eval → 偏爱实验室 → Bundle → 通勤比较器**。四项支持自己的材料或条件，分别导出复核报告、海报、经营假设卡和通勤决策卡；Agent 与 RAG 保留在17项作品库。本轮保留官网原有视觉和动效。[统一审阅与修改记录](docs/FOUR-SELECTED-20261030.md)。

2026-10-29 历史更新：当时的默认精选为 **Agent 执行评测台、Eval Lab、偏爱实验室、Bundle Lab**，分别看执行恢复、输出复核、个人偏好与商业收益。「AI / Agent」方向增加 **可信 RAG 实验台**，每个方向仍为四项，Eval 始终保留。作品库保留全部 17 项；新工具使用真实界面封面，新增各自设计过程。[本轮实现与验证](docs/NEW-WORK-SHOWCASE-20261029.md)。

2026-11-01 德州板块更新：**Poker Lab · 手牌与训练** 在原 EV 沙盘上补上真实牌面与加权范围计算、位置训练和错题重练。官网保留原有主题、牌阵与三个入口，增加可直接作答的小示例；完整逻辑仍在 [独立仓库](https://github.com/AndyZhang666666/poker-ev-calculator)维护。[实现与本轮验收](docs/POKER-LAB-20261101.md)。

</details>

<details>
<summary>之前的发布说明与生活产品记录</summary>

# Andy Zhang · 个人官网

2026-10-29 早期评审记录：四个精选展示独立复核、单变量与授权、条件预演、订单候选与收益账本；更换四张实际结果封面，修正案例归属，AI 观点连接自己的实践。[本轮实现与复查](docs/SHOWCASE-DECISIONS-20261029.md)。开发分支的同步与正式 Pages 发布分别记录。

2026-10-28 官网更新：在「关于我」之后提供四项可操作精选，替换九个工具的真实缩略图，十五项作品按工具、案例、扑克分组；产品原则区连接具体作品，采用同一套玻璃材质与有限动效。正式版本由 `main` 发布；[实现、来源与验证](docs/DEMO-SHOWCASE-20261028.md)。

2026-10-27 官网主版本更新：保留原版布局、主题与动效，精简个人与项目说明，增加四篇产品设计案例，打磨五个 Demo 的操作界面。「关于 AI」保留原版四条判断与来源。开发记录见 [CHANGELOG](CHANGELOG.md)。

线上站点：[andyzhang666666.github.io](https://andyzhang666666.github.io/)。当前为根目录静态站点，通过 `main` 的 GitHub Pages 发布，无需构建。

主要内容来自 `data.json`；精选内容和完整项目卡直接生成在 HTML 中，交互按需增强，其他板块沿用 `app.js`。内容更新可运行 `node scripts/update-content.mjs`；仅本地评审时可加 `--local`。当前机器的完整本地预览使用 `打开本地预览.command`，相关说明见 [LOCAL-REVIEW](LOCAL-REVIEW.md)。本地对照页和辅助脚本保留在源码仓库，不作为公开网站页面发布。

## 产品设计案例

- [Agent 执行与失败恢复](https://andyzhang666666.github.io/cases/execution/)：批准与具体变更绑定，超时查询原操作，依据最终状态判定完成。
- [RAG 依据与适用条件](https://andyzhang666666.github.io/cases/rag/)：先选资料范围与生效版本，再检索、核对引文；条件改变后重新检索。
- [AI 输出如何被信任](https://andyzhang666666.github.io/cases/trust/)：评分、证据定位与独立人工复核。
- [AI 如何理解个人偏好](https://andyzhang666666.github.io/cases/taste/)：单变量比较、授权范围与可撤回记忆。
- [AI 如何参与共同决策](https://andyzhang666666.github.io/cases/shared-choice/)：条件确认、无副作用预演与同版共同接受。
- [套餐值得上线吗](https://andyzhang666666.github.io/cases/bundles/)：分开计算增量贡献与既有顾客让利。

## 独立生活产品

| 作品 | 产品判断与可体验闭环 | 说明 |
|---|---|---|
| [随便局](https://andyzhang666666.github.io/suibianju/) | 不用多数票覆盖底线；自愿预算建议 → 草稿预演 → 本人确认 → 逐人接受 → 决定单 | [README](suibianju/README.md) · [PRD / 第二轮](suibianju/docs/V2.md) · [更新记录](suibianju/CHANGELOG.md) |
| [TasteRoom · 偏爱实验室](https://andyzhang666666.github.io/tasteroom/) | 喜欢整张不能直接归因到每个参数；单变量对照 → 明确范围 → 场景/内容验证 → 偏好说明书与 SVG | [README](tasteroom/README.md) · [PRD / 第二轮](tasteroom/docs/V2.md) · [更新记录](tasteroom/CHANGELOG.md) |

两者均可免 Key 运行，公开版使用明确标注的本地规则，不调用真实模型。随便局为 3–5 位虚构角色的单人模拟，不是真实协作；偏爱实验室的线索不是人格结论或模型准确率。人物、餐厅和海报活动均为原创虚构样例，没有真实用户效果宣称。

改动与验证：[CHANGELOG.md](CHANGELOG.md) · [随便局 PRD](suibianju/docs/PRD.md) · [部署说明](suibianju/docs/IMPLEMENTATION.md)。

本轮计划与验收：[方案](docs/lifestyle-v2/PLAN.md) · [浏览器验收脚本](docs/lifestyle-v2/test-upgrades.mjs)。原网站格式、主题、交互、履历与其他 Demo 保持不变。

</details>
