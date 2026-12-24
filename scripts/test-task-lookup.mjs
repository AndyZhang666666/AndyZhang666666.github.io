import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tasks} from '../content/task-portfolio.mjs';
import {work,quickTasks,evidence,resumes} from '../content/resume-profile.mjs';
import {lookup} from '../assets/task-search.mjs';
const ids=q=>lookup(q).items.map(x=>x.task.id);
for(const q of ['产品经理','产品','B端产品经理','Product manager','员工福利']){
  assert.deepEqual(ids(q),[],q);
}
for(const q of ['企业数字员工','负责企业数字员工产品','人工审批和版本回退','Digital worker','Digital employee','Agent 超时恢复']){
  assert.deepEqual(ids(q),['agent'],q);
}
for(const q of ['AI 视频创作产品','负责 AI 视频创作产品','video creation']){
  assert.deepEqual(ids(q),['studio-script','studio-credits'],q);
}
for(const [q,id] of Object.entries({
  '复核评分':'eval','LLM-as-judge':'eval','User growth':'growth','用户增长':'growth',
  '海外商业化':'bundle','大模型评测':'eval','知识库 检索 RAG':'rag','Creative tools':'taste',
  '通勤方案比较器':'catalog-commute','扑克玩家类型测试':'catalog-poker-quiz','投研 Agent':'catalog-research-agent'
}))assert.equal(ids(q)[0],id,q);
for(const q of [
  '负责企业数字员工产品，设计多步 Agent 工具调用、审批、权限控制和超时后的异常恢复，建立任务成功率评测。',
  '负责海外订阅增长、优惠券、A/B实验与毛利，提高付费转化。',
  '负责 AI 视频创作产品，改进分镜、角色一致性、生成成本与剧本修订体验。'
]){
  const tasks=ids(q);
  assert.ok(tasks.length && !tasks.some(id=>/commute|poker/.test(id)),q);
}
for(const task of tasks.slice(0,4))for(const title of task.title)assert.equal(ids(title)[0],task.id);
for(const [id,...labels] of quickTasks)for(const title of labels)assert.equal(ids(title)[0],id);
for(const [query,first] of Object.entries({'阿语搜菜':'search','同款误判':'matching','折扣卡资格':'railcard','团队积分池':'credit','订阅权益升级':'premium','联合会员':'membership','留学咨询':'content-growth','商家首投':'catalog-first-flight','资料问答':'knowledge','核对财报':'filing','模糊语音':'voice','merchant performance max':'pmax','SKU matching':'matching','railcard eligibility':'railcard'}))assert.equal(ids(query)[0],first,query);
assert.deepEqual(ids('算清补贴增量'),['subsidy','bundle']);
// Keep interactive ad checks distinct from the employer's actual work record.
for(const q of ['商家首投','广告投放','广告素材诊断','增量归因','投放归因','首投之前','首次投放广告',
  'campaign setup','first campaign','Ad creative review','ad incrementality','Before You Boost','Paid ads']){
  assert.deepEqual(ids(q),['catalog-first-flight','pmax'],q);
}
const [simulation,experience]=lookup('商家首投').items.map(item=>item.task);
assert.equal(simulation.url,'/first-flight/');
assert.deepEqual(simulation.kind,['独立模拟','Independent simulation']);
assert.ok(!simulation.owner);
assert.equal(experience.url,'/#evidence-pmax');
assert.equal(experience.owner,'google');
for(const q of ['Google Ads 经历','Google Ads 广告首投经历','Google Ads campaign setup experience','PMax','广告投放；Google Ads 经历']){
  assert.equal(ids(q)[0],'pmax',q);
}
assert.deepEqual(ids('商家首投；用户增长'),['catalog-first-flight','growth','pmax']);
assert.deepEqual(ids('广告投放；套餐毛利'),['catalog-first-flight','bundle','pmax']);
assert.deepEqual(lookup('广告素材诊断；海底种植').missing,['海底种植']);
for(const [q,id] of Object.entries({'套餐':'bundle','补贴':'bundle','套餐毛利':'bundle','付费墙':'pricing','用户增长':'growth'})){
  assert.equal(ids(q)[0],id,q);
  assert.ok(!ids(q).includes('catalog-first-flight'),q);
}
for(const q of ['产品经理','独立项目','Independent demo','incrementality','投放产品经理']){
  assert.ok(!ids(q).includes('catalog-first-flight'),q);
}
// Separate the hiring task from an industry noun or a secondary responsibility.
for(const [query,first] of Object.entries({
  '增长产品经理，获客和留存':'growth',
  'Growth, retention, incentives':'subsidy',
  'User growth, acquisition, retention and monetization':'growth',
  'Build evals for an agent':'eval',
  'Pricing and packaging, subscriptions, checkout':'pricing',
  'Compare designs':'taste'
}))assert.equal(ids(query)[0],first,query);
assert.ok(!ids('Pricing lead designs packages for partners').includes('taste'));
assert.deepEqual(ids('复核模型评语'),['quality','eval']);
const mixed=lookup('模型评测；套餐毛利；线上搜索排序实验；海底种植');
assert.deepEqual(mixed.items.map(item=>item.task.id).sort(),['bundle','quality','search']);
assert.deepEqual(mixed.missing,['海底种植']);assert.deepEqual(mixed.limitations,[]);
assert.deepEqual(lookup('独立训练排序模型').limitations,['独立训练排序模型']);
assert.equal(ids('online search ranking experiments')[0],'search');
assert.equal(ids('商品推荐；触达').length,2);
assert.equal(ids('evaluate a transaction in Prague').length,0);
const html=fs.readFileSync('index.html','utf8'),data=JSON.parse(fs.readFileSync('data.json','utf8'));
for(const e of evidence)assert.ok(html.includes('id="evidence-'+e.id+'"')&&html.includes(e.desc[0]),e.id);
for(const [id] of resumes)assert.ok(html.includes('/assets/cv/'+id+'.pdf')&&fs.existsSync('assets/cv/'+id+'.pdf'));
assert.equal(work.length,7);assert.equal(data.education[0].period,'2024.09 – 2026.03');
assert.deepEqual(data.experience.map(e=>e.period),['2026.07 – 至今','2026.01 – 2026.06','2025.09 – 2026.01','2024.07 – 2024.10','2024.04 – 2024.07','','']);
console.log('Verified bilingual task routes, limits, destination evidence, seven work entries and three PDF links.');

for(const alias of ['AI PM','AI产品经理','AI 产品经理','AI product manager'])assert.equal(ids(alias)[0],'eval',alias);
for(const query of ['产品','产品经理','Product Manager'])assert.deepEqual(ids(query),[]);
const roleExpectations={
 '技术原理如何讲给普通人':'education','Agent 产品经理':'agent','用户增长':'growth','商业化产品经理':'bundle',
 'AI Native 创新产品':'taste','数字员工':'agent','创作门槛':'taste','剧本':'studio-script','内容创作':'studio-script',
 '双语搜索':'studio-menu','增长实验':'growth','付费转化':'pricing','企业知识库':'rag','投研分析':'filing',
 '控制优惠券成本':'bundle','流程自动化':'fde','生成积分退款':'studio-credits','出行':'catalog-commute',
 '负责 AI Agent 工具调用、执行失败恢复、权限和履约可靠性，搭建 Agent 评测与上线门槛。':'agent',
 '优化搜索排序，提升跨语言查询的召回，减少错配。':'studio-menu',
 '实验设计':'growth','AI设计工具':'taste','AI 设计工具':'taste','广告投放':'catalog-first-flight'
};
for(const [q,id] of Object.entries(roleExpectations))assert.equal(ids(q)[0],id,q);
for(const q of ['智能眼镜','跨境电商','内容安全','违规审核','内容社区治理','创作者冷启动','训练推荐系统','训练推荐模型','信息流模型训练','feed ranking training','recommender training','creator cold start']){
  const r=lookup(q);assert.equal(r.gaps.length,1);assert.ok(r.gaps[0].neighbor.url);assert.ok(!r.items.length,q);
}
for(const q of ['付费转化','增长产品经理','投研分析'])assert.doesNotMatch(lookup(q).items[0].task.url,/^\/cases\//);
for(const q of [
  '下一屏','The Next Six','推荐策略','信息流','内容分发','内容社区','推荐纠偏','内容推荐','推荐系统',
  '信息流内容分发，提升用户留存率','feed recommendations','Feed ranking','Recommender feedback','Recommender systems','Content recommendations',
  '推荐排序','推荐产品经理','推荐多样性','推荐负反馈','个性化推荐','短视频推荐','为什么总是给我推同样的视频',
  '替朋友查的','今天看够了','不想看这个作者','不感兴趣反馈','Hide this creator','I looked this up for a friend','Enough camping for today',
  'Recommender strategy','Recommendation ranking','Feed diversity','Personalised recommendations','Personalized feed','Content distribution'
]){
  const result=lookup(q);
  assert.equal(result.items[0]?.task.id,'catalog-next-screen',q);
  assert.equal(result.items[0].task.url,'/next-screen/',q);
  assert.deepEqual(result.gaps,[],q);
}
const feedAndKnowledge=lookup('推荐系统；企业知识库');
assert.deepEqual(feedAndKnowledge.items.slice(0,2).map(({task})=>task.id),['catalog-next-screen','rag']);
assert.deepEqual(feedAndKnowledge.gaps,[]);
assert.deepEqual(lookup('内容分发；社区治理').gaps.map(g=>g.part),['社区治理']);
for(const q of ['跨语言搜索','搜菜','搜索排序']){
  assert.deepEqual(ids(q),['search','studio-menu'],q);
  assert.equal(lookup(q).items[1].task.url,'/studio/menu/',q);
}
assert.equal(ids('RAG')[0],'rag');
assert.deepEqual(ids('商品推荐；触达'),['family','discovery']);
for(const q of ['信息流广告','广告推荐策略','商品推荐策略','商品推荐排序','电商个性化推荐','Ad recommendation strategy','Product recommendation systems'])assert.ok(!ids(q).includes('catalog-next-screen'),q);
for(const q of ['推荐','推荐产品','给我推荐产品经理','你推荐哪个作品','推荐扑克训练','feedback','recommendations','recommend a product']){
  const r=lookup(q);
  assert.deepEqual(r.items,[],q);
  assert.deepEqual(r.gaps,[],q);
}
assert.equal(ids('Family meal recommendations')[0],'family');
for(const q of ['推荐排序模型训练','recommender algorithm','train a personalized feed']){
  const r=lookup(q);
  assert.deepEqual(r.items,[],q);
  assert.equal(r.gaps[0]?.neighbor.id,'catalog-next-screen',q);
}
assert.deepEqual(ids('信息流广告投放，负责投放增量评估'),['catalog-first-flight','pmax']);
assert.deepEqual(ids('负责推荐系统的冷启动、内容多样性和负反馈，优化长期留存'),['catalog-next-screen','growth','content-growth']);
console.log('Role aliases, direct demo routes, general job terms and adjacent-only evidence verified.');

for(const q of ['复核 AI 对一篇小说的评分','核对这段台词的评语','AI 给小说开场扣分合理吗','模型评语引用的原句有依据吗','Review the AI score for a short story','质疑剧本的评分']){
  assert.equal(ids(q)[0],'eval',q);
}
for(const q of ['信用评分复核','复核信用评分','检查酒店评分','Check my credit score','电影评分','小说创作'])assert.ok(!ids(q).includes('eval'),q);
assert.equal(ids('这套字体偏好该记住吗')[0],'taste');
assert.equal(ids('折扣怎么设才能保本')[0],'bundle');
assert.equal(ids('核对一段剧本的评分；企业知识库')[1],'rag');
console.log('Creative writing review, preference and margin questions checked against unrelated scores.');
