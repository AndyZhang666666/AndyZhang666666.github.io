import {evalPublicCoverUrl} from './public-covers.mjs';
// Product description, never career facts or calculated results.
const L=(zh,en)=>({zh,en});
export const productDepthStudies={
 trust:{
  image:evalPublicCoverUrl,secondaryImage:'paths/eval.jpg',
  caption:L('Eval Lab · 自有文稿、人工审阅与版本关系','Eval Lab · Personal text, manual review and versions'),
  title:L('从一条争议，走到下一版。','From a disputed judgement to the next draft.'),
  summary:L('带自己的创意文本，先人工审阅或导入已有评价。核对依据、留下处理项，把改稿与原稿放在同一条证据链里。','Bring creative text for manual review or import an existing evaluation. Check evidence, track actions and connect the revision to its source.'),
  watch:L('结构 2/5 的引文确实存在。如果提交的是开场片段，你还会用结尾不完整的理由扣分吗？带着试判进入工作台，确认后才会保存。重复引文可以对照上下文定位，换用途后单独复核。','The quote exists. Does a missing ending justify 2/5 for an opening excerpt? Compare repeated quotes in context and review each brief separately. Confirm a tentative verdict to save it.'),
  status:L('历史回放、外部结果与人工审阅分别标明；主要任务免 Key，不产生模型调用','Historical replay, external results and manual review are labelled separately; core tasks need no Key or model call'),
  role:L('独立设计并实现材料用途、人工审阅、严格导入、证据复核、处理项、改稿关系与报告。沿用原五维评分与历史输出；人工意见不改写模型成绩。','Independently designed and implemented purpose declarations, manual review, strict import, evidence checks, actions, revisions and reporting. Original dimensions and historical outputs are retained; human opinions never overwrite model scores.'),
  decisions:[
   {title:L('没有模型，也能完成审阅','Make review useful without a model'),text:L('只带原文即可按五维记录意见、引用和处理项。没有模型结果时明确显示尚无评测，不填零分，不计入裁判一致率。','Review text with five-dimension notes, quotations and actions without a model result. Missing model evaluations stay missing, never zero or part of judge-agreement statistics.')},
   {title:L('判断是否适用，先于比较高低','Check applicability before comparing scores'),text:L('完整短篇与开场片段的用途分别声明；不适用意见属于人工解释层。用途、模型或标准不一致时展示比较限制，原分与均分保持原样。','Declare complete stories and opening excerpts separately. Applicability notes belong to the human layer. Different purposes, models or standards limit comparison without changing original scores or averages.')},
   {title:L('处理完成，不等于问题解决','Finishing an action is not proof of resolution'),text:L('处理项关联维度与来源，新建修改稿时选本次处理的问题。旧稿、旧评价仍可回看，后续审阅才确认是否解决；报告先列未解决项。','Actions link to dimensions and records, then to a new draft. Keep old text and evaluations; later review determines resolution. Reports lead with unresolved work.')},
  ],
  artifact:L('含原文版本、用途、原始评价、人工意见和处理历史的 Markdown／JSON 报告；无模型时为人工审阅报告。','Markdown/JSON with text versions, purpose, original results, human review and actions; reports without model output are labelled manual reviews.'),
  proof:L('历史原文、评分和结果标识保留。本轮对自有材料、人工审阅、导入与改稿路径进行独立验证；具体检查及未测范围见仓库记录，不把界面完成写成模型质量提升。','Historical text, scores and identifiers are retained. Personal-material, manual-review, import and revision paths are verified separately; repository records state checks and limits, without claiming better model quality.'),
 },
 taste:{
  image:'paths/mood.jpg',secondaryImage:'paths/second.jpg',
  caption:L('偏爱实验室 · 按感受找方向，换一份文案复验','TasteRoom · Choose a mood, then try a second brief'),
  summary:L('想让人停下来看，还是先看清主题？从 6 种感受里选一个，比较 3 种推荐。再换文案，看看相同的设计还能不能用。','Should people stop to look or read the title first? Pick one of six moods, compare three suggestions, then try a second brief.'),
  watch:L('首页先试 6 种构图。完整版提供 12 种构图和 24 个主题。点「换稿对照」，用另一份文案单独比较字体、留白或配色，再决定要记住什么。','Try 6 layouts here or 12 layouts and 24 themes in the studio. Use a second brief to isolate type, spacing or colour before choosing what to remember.'),
  role:L('我把画布、偏好和诊断分开。对比两种构图后，还能单独换字体，检查层级与边距。试排可撤回，长期偏好单独授权。','I separated the canvas, preference and diagnostics. Compare layouts, isolate typography, and review hierarchy and margins. Trial changes are reversible. Memory requires explicit consent.'),
  decisions:[
   {title:L('输出尺寸改变，构图就重新组织','Reflow when the output format changes'),text:L('竖版、方形、横版分别计算文字和主图区域；空字段不占位置。过密时保留原文并给修复入口，未解决的遮挡不允许作为成品导出。','Portrait, square and landscape recalculate text and image regions. Empty fields take no space. Dense copy is retained with repair controls; unresolved overlap blocks final export.')},
   {title:L('当前画布为什么长这样','Make the artwork’s provenance visible'),text:L('区分当前场景授权、全局继承和临时改动。恢复场景方向复用原规则，不写新记忆；换内容可检查哪些偏好被沿用。','Distinguish scene consent, inherited global rules and temporary edits. Restoring a scene direction reuses its rule without new memory; new content reveals what carried forward.')},
   {title:L('作品快照与长期偏好各存一份','Separate artwork snapshots from durable preference'),text:L('候选带文案、尺寸、参数与主图引用，恢复前确认替换影响。图片只在本机；导出不附私人反馈，说明书独立且可撤回、重新导入。','Candidates include copy, size, parameters and image reference, with replacement confirmation. Images stay local; exports omit private feedback. Preference briefs remain separate, reversible and importable.')},
  ],
  artifact:L('900×1200、1080×1080或1600×900的PNG／SVG作品、两份本机候选，以及独立的场景偏好说明书。','PNG/SVG artwork at900×1200,1080×1080 or1600×900, two local candidates and a separate scoped preference brief.'),
  proof:L('第二份文案只用于预览。关闭对照后原文与偏好不变，应用诊断建议后可以撤销。是否更容易完成第一张作品还需要真人试用。','The second brief is temporary. Closing it preserves the original copy and preferences. Diagnostic changes can be undone. First-time completion still needs user testing.'),
  tradeoff:L('同一构图遇到更长的标题可能失效。诊断能指出边距和层级问题，作品适不适合受众仍由创作者判断。','A longer title can break a layout. Diagnostics flag margin and hierarchy issues. The author decides what fits the audience.'),
 },
 bundles:{
  image:'paths/bundle.jpg',secondaryImage:'bundle-ledger.jpg',
  caption:L('Bundle Lab · 输入基线、双人群账本与方案快照','Bundle Lab · Baseline, population ledger and scenario snapshots'),
  summary:L('带商品与订单构成建立基线，比较三份套餐方案。看清新增贡献、既有顾客让利与平衡点，再写验证计划、回填观察。','Build a baseline from products and order composition, compare three bundle scenarios, inspect gains, leakage and break-even, then plan a test and record observations.'),
  watch:L('可乐和鸡腿饭打 88 折，采纳率调到 25%。每百单只多赚 0.44 元。试着每单加一分钱成本，再决定是否扩大试验。','Try 12% off at 25% adoption. The gain is just ¥0.44 per 100 orders. Add ¥0.01 per covered order before deciding whether to expand the trial.'),
  role:L('独立实现订单CSV预览与参考价确认、基线适配、原双人群账本、三方案、条件地图、验证计划与观察回填。所有收益复用原模型，不增加价格弹性或最优定价预测。','Independently implemented CSV preview and reference-price confirmation, baseline adapters, the original two-population ledger, three scenarios, a condition map, validation planning and observations. All returns reuse the original model without elasticity or optimal-price forecasts.'),
  decisions:[
   {title:L('先说清楚这些订单代表什么','Define what the order baseline represents'),text:L('按订单聚合商品出现关系，多单价先展示再确认参考价；实际覆盖单数与每100单比较单位分开。数量和实付不被偷换成已核对收入。','Aggregate SKU presence by order and confirm a reference price when prices vary. Separate observed covered-order count from the per100 comparison unit. Quantity and paid revenue are not silently inferred.')},
   {title:L('贡献与让利必须一起看','Keep gains and discount leakage together'),text:L('新增毛利、既有让利、增量毛利与平衡采纳率共同呈现。条件地图只预演；三份方案是独立快照，不能随滑杆漂移或把收益相加。','Show new margin, existing-buyer discounts, incremental margin and break-even together. The map only previews; three scenarios are independent snapshots, never drifting with sliders or summed as returns.')},
   {title:L('下一步是试验，不是自动上线','Move toward a test, not automatic rollout'),text:L('带入方案口径、平衡点和待验证项，补充对照、观察时长与护栏。回填率只与假设作描述比较，确认后复制为新工作假设，原方案和计划保留。','Carry scope, break-even and assumptions into a plan with controls, duration and guardrails. Observed rates are descriptive; explicitly copy them to a new assumption while preserving the original plan and scenario.')},
  ],
  artifact:L('Markdown／JSON假设卡：方案差异、选择理由、基线口径、双人群账本、验证计划与已有观察。','Markdown/JSON assumption card with scenario changes, rationale, baseline, population ledger, plan and available observations.'),
 },
 rag:{
  image:'showcase/rag-lab-craft.png',secondaryImage:'paths/rag.jpg',
  caption:L('可信 RAG · 就地核对引用，区分采用与插入','Trustworthy RAG · Inspect citations locally; adopt and insert separately'),
  summary:L('对照日期、资料版本和任务条件，组织有依据的答复。内置案例可改条件，自己的资料可本机检索；未知条款留待确认。','Draft an answer against dates, source versions and task facts. Change built-in cases or search personal sources locally; unknown clauses remain unconfirmed.'),
  watch:L('显示器在 6 月 30 日和 7 月 1 日的借期不同。再试相机条款，看看为什么写着 15 天的原文不适用于普通申请。','Compare monitor loans on 30 June and 1 July. Then check why a 15-day camera exception does not apply to ordinary requests.'),
  status:L('免模型示例／本机自有资料分别标明；真实模型接口默认关闭，未调用上游','Model-free examples and local personal sources are labelled separately; the model interface is disabled by default with no upstream calls'),
  role:L('独立实现资料范围、版本与生效期选择、文本检索、证据定位、事实确认、答复记录与待重查状态；本地API保留会话与范围检查，真实模型另行配置和验证。','Independently implemented source scope, version/effective-date selection, retrieval, evidence location, fact confirmation, answer records and staleness. The local API retains session and scope checks; real models need separate configuration and validation.'),
  decisions:[
   {title:L('检索到，不等于适用','Retrieval does not establish applicability'),text:L('先限定资料、日期与版本，再核对支持当前事项的条件。缺少、冲突或未来条款不被补成确定答案，引用定位只证明文字匹配。','Scope sources, date and version before checking task conditions. Missing, conflicting or future clauses do not become certain answers; citation location proves text matching only.')},
   {title:L('变了条件，就保留旧结论的边界','Retain the conditions behind an old answer'),text:L('答复绑定问题、事实、业务日期与实际引文。日期或资料变化后先标待重查，重新运行后才显示新结果；人工补写与证据原句分开。','Bind each answer to question, facts, date and actual citations. Date/source changes mark it stale before a new run; manual additions remain distinct from quoted evidence.')},
   {title:L('自己的资料，不冒充通用语义理解','Personal sources are not automatic semantic understanding'),text:L('本机导入后先确认资料元数据，真实检索并组织草稿。范围外条款保持原文和人工判断；API默认关闭，不会因缺Key假装生成成功。','Confirm source metadata, retrieve actual text and organise a draft locally. Unsupported clauses remain evidence for human judgement; the API is off by default and missing credentials never produce simulated model success.')},
  ],
  artifact:L('带问题、条件、来源与待确认项的答复单，支持复制、Markdown和JSON工作记录；个人全文只在明确选择时附出。','An answer sheet with question, conditions, sources and unresolved items, available as copy, Markdown and JSON. Personal source text is included only by explicit choice.'),
  tradeoff:L('受控规则便于查证，覆盖范围也更窄。任意资料仍需要人确认含义，真实模型与生产权限要另行验证；公开示例不证明企业知识库效果。','Controlled rules are inspectable but narrower. Arbitrary sources need human interpretation; real models and production permissions require separate validation. Public examples do not establish enterprise performance.'),
 },
};
