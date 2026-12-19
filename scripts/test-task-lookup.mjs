import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tasks} from '../content/task-portfolio.mjs';
import {work,quickTasks,evidence,resumes} from '../content/resume-profile.mjs';
import {lookup} from '../assets/task-search.mjs';
const ids=q=>lookup(q).items.map(x=>x.task.id);
for(const q of ['产品经理','产品','AI 产品经理','B端产品经理','Product manager','AI product manager','员工福利']){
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
  '海外商业化':'bundle','大模型评测':'quality','知识库 检索 RAG':'rag','Creative tools':'studio-script',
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
for(const [query,first] of Object.entries({'阿语搜菜':'search','同款误判':'matching','折扣卡资格':'railcard','团队积分池':'credit','订阅权益升级':'premium','联合会员':'membership','留学咨询':'content-growth','商家首投':'pmax','资料问答':'knowledge','核对财报':'filing','模糊语音':'voice','merchant performance max':'pmax','SKU matching':'matching','railcard eligibility':'railcard'}))assert.equal(ids(query)[0],first,query);
assert.deepEqual(ids('算清补贴增量'),['subsidy','bundle']);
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
