// Match the work an interviewer describes. Roles are fallback routes only.
// Each suggestion leads to a real action or clearly identified reading material.
// Match a feed task or a control visitors saw in the demo. A request to
// recommend a product, project or job is not in itself a ranking brief.
const feedZh=/信息流|内容(?:分发|推荐|社区)|(?:个性化|短视频|兴趣)推荐|推荐(?:策略|系统|排序|纠偏|负?反馈|多样性|去重|机制|体验|内容去重)|^(?:负责|优化)?推荐产品(?:经理|设计|岗)|为什么(?:总是|一直)?给我推|(?:给用户|调整|改善|优化)推荐内容|不感兴趣.{0,8}(?:反馈|推荐)/;
const feedEn=/\b(?:feed (?:ranking|recommendations?|feedback|diversity|personali[sz]ation|preferences)|content (?:recommendations?|distribution)|personali[sz]ed (?:feed|recommendations?)|recommend(?:er|ation) (?:systems?|feedback|strategy|ranking|diversity|product manager))\b/i;
const feedControls=/^(?:替朋友查的|今天看够了|不想看这个作者|不感兴趣|一条完播|i looked this up for a friend|enough camping for today|hide this creator|not interested)$/i;
const feedWork=text=>feedZh.test(text)||feedEn.test(text)||feedControls.test(text);
const modelTraining=/训练|微调|调优|\b(?:train\w*|fine[- ]?tun\w*)\b/i;
const paths=[
  // Specific requests take precedence over a broader product area.
  [/投研\s*agent|investment research agent/i,'catalog-research-agent'],
  [/\bevals?\b.{0,55}\bagents?\b/i,'eval agent'],
  [/\b(?:chunking|hybrid search|vector databases?)\b/i,'rag fde'],
  [/企业数字员工|agent\s*超时恢复|digital (?:worker|employee)/i,'agent'],
  [/视频创作|video creation/i,'studio-script studio-credits'],
  [/moneti[sz]ation growth/i,'bundle growth'],
  [/科普|技术(?:原理|概念|可视化)|复杂.{0,12}(?:讲给|讲清|普通人|非专业)|explain.{0,30}(?:technical|non-technical)/i,'education taste'],
  [/智能座舱|车载语音|语音助手|cockpit/i,'voice'],
  [/客服工单|数字员工|工具调用|执行失败|智能体|执行可靠|失败恢复|\bagents?\b|agent(?:评测|执行)|tool call|retries/i,'agent studio-credits'],
  [/企业知识库|资料权限|版本冲突|引用质量|智能检索|AI\s*搜索|知识检索|\bRAG\b|knowledge base|retrieval augmented/i,'rag fde'],
  [/审批流程|异常接管|运营效率|流程自动化|客户交付|企业\s*AI|\bFDE\b|forward deployed|workflow automation/i,'fde agent'],
  [/新手创作|创作门槛|设计工具|美学|审美|海报|产品设计|AI\s*Native|design tools?|creative tools?|graphic design/i,'taste studio-script'],
  [/剧本|脚本创作|分镜|改一场戏|内容创作|视频创作|AI\s*创作|AIGC|视频剪辑|台词|一致性检查|scriptwriting|screenplay|video creation/i,'studio-script taste'],
  [/评测标准|评测报告|测试用例|裁判校准|评价量表|模型评估|大模型评测|模型效果|llm eval|eval rubric/i,'eval filing'],
  [/财报核验|投研分析|公告核验|filing eval/i,'filing eval'],
  [/双语搜索|搜索策略|搜索产品|搜推策略|搜索排序.{0,10}提升|跨语言查询|跨语种搜索|查询.{0,6}召回|误排|搜索质量|search (?:quality|product|pm)|bilingual search/i,'studio-menu search'],
  [/用户增长|增长产品|增长策略|增长实验|激活|流失环节|新手引导|拉新|次日留存|长期留存|实验设计|增长分群|用户留存|活动留存|growth|activation|onboarding|retention|a\/b test/i,'growth content-growth'],
  [/付费墙|试用期|付费转化|开通会员|首购转化|续费|订阅定价|paywall|trial conversion|subscription pricing/i,'pricing studio-credits'],
  [/^补贴$/,'bundle subsidy'],
  [/商业化|优惠券|让利|套餐毛利|盈利|促销|moneti[sz]ation|profit margin|unit economics/i,'bundle growth'],
  [/退款|实扣|积分退回|赠分|refund|credit expiry/i,'studio-credits credit'],
  [/通勤|出行|commut(?:ing|e)/i,'catalog-commute'],
  [/多人决策|线下聚会|朋友聚餐|饭局|group dining/i,'group'],
  [/自由职业|跳槽|offer对比|career decision/i,'decision-lab'],
];
const gaps=[
  [/^(?:信用卡|银行|酒店|航班).{0,6}退款/i,'studio-credits','行业退款流程','Industry refunds'],
  [/推荐(?:算法|模型)|\b(?:recommendation|recommender) (?:models?|algorithms?)\b|^recommender$/i,'catalog-next-screen','推荐模型与算法','Recommendation models and algorithms'],
  [/创作者冷启动|creator cold[- ]start/i,'catalog-next-screen','创作者冷启动','Creator cold start'],
  [/社区治理|community governance/i,'catalog-next-screen','社区治理','Community governance'],
  [/内容安全|内容审核|违规审核|content moderation|trust and safety/i,'rag','内容审核','Content moderation'],
  [/跨境电商|cross[- ]border (?:commerce|e-?commerce)/i,'matching','跨境电商','Cross-border commerce'],
  [/AI\s*眼镜|智能眼镜|smart glasses/i,'voice','智能眼镜','Smart glasses'],
];
export const generic=new Set('产品 经理 产品经理 个人 工具 体验 设计 策略 模拟 分析 模型 项目 用户 数据 运营 业务 工作 作品 创新 方案 product products tool tools strategy manager design general ai pm'.split(' '));

// A quotation in a policy and a score on a short story are different jobs.
// Ask for both the material and the check before overriding a broader category.
function reviewsWriting(text){
  const copy=/小说|短篇|文稿|创意文本|故事|对白|台词|剧本|稿件|作文|\b(?:novel|short story|fiction|story|script|manuscript|creative writing)\b/i;
  const judgment=/评分|打分|低分|扣分|评语|给分|分数|评测|\b(?:scores?|scoring|grades?|ratings?|critiques?)\b/i;
  const check=/复核|核对|质疑|依据|合理|公平|检查|不服|核实|复查|验证|\b(?:check|review|verify|audit|justify|fair|challenge)\b/i;
  const evaluator=/模型|裁判|AI|LLM|machine/i;
  const grounded=/引文|原句|原文|引用|证据|\b(?:evidence|quote|citation)\b/i;
  return judgment.test(text) && (copy.test(text) && (check.test(text)||evaluator.test(text))
    || check.test(text) && grounded.test(text) && evaluator.test(text));
}

export function intentFor(input){
  const text=input.normalize('NFKC').trim().replace(/\s+/g,' ');
  // A branded work-history request refers to the original walkthrough. The
  // independent simulator is the destination for general ad setup and lift.
  if(/谷歌广告|\b(?:google\s*ads?|pmax|performance max)\b/i.test(text))return {ids:['pmax'],named:true};
  if(/首投|首次投放|广告投放|投放广告|商家广告|广告素材|投放归因|增量归因|投放增量|广告增量|\b(?:paid ads?|advertis(?:ing|ements?)|campaign set[ -]?up|first (?:ad )?campaign|ad (?:incrementality|creative review)|before you boost)\b/i.test(text)){
    return {ids:['catalog-first-flight','pmax']};
  }
  const feed=feedWork(text);
  if(feed && /(?:商品|广告|电商|账号).{0,6}(?:推荐|信息流)|信息流广告|\b(?:products?|ads?|e-?commerce) (?:recommend\w*|feed)|\bfeed ads?\b/i.test(text)){
    return {gap:['其他推荐场景','Other recommendation tasks'],ids:['studio-menu']};
  }
  if(modelTraining.test(text)&&(feed||/推荐(?:算法|模型)|\brecommend(?:er|ation)s?\b/i.test(text))){
    return {gap:['推荐模型训练','Recommender training'],ids:['catalog-next-screen']};
  }
  const gap=gaps.find(([test])=>test.test(text));
  if(gap)return {gap:gap.slice(2),ids:[gap[1]]};
  if(feed)return {ids:['catalog-next-screen']};
  if(reviewsWriting(text))return {ids:['eval']};
  if(/(?:字体|配色|构图|排版).{0,15}(?:偏好|记忆|沿用|保留)|(?:偏好|记住|沿用|保留).{0,15}(?:字体|配色|构图|排版)|\b(?:font|typography|layout) preferences?\b/i.test(text))return {ids:['taste']};
  if(/(?:套餐|打折|折扣|促销).{0,15}(?:亏|赚|划算|回本|保本|盈亏|毛利)|(?:赚|盈亏|保本|回本).{0,14}(?:套餐|促销|打折)|\bbundle.{0,18}(?:margin|profit|break[- ]?even)/i.test(text))return {ids:['bundle']};
  const path=paths.find(([test])=>test.test(text));
  if(path)return {ids:path[1].split(' ')};
  if(/(?:AI|大模型|人工智能)\s*(?:产品(?:经理)?|PM\b|product manager)|\bPM\s*AI\b/i.test(text))return {ids:['eval','agent','taste'],role:true};
  return null;
}
