import {objects} from '../content/studio-objects.mjs';
import { containsKeyword, requirements } from './evidence-core.mjs';
import {catalogTasks} from '../content/task-inventory.mjs?v=20261224-next';
import {intentFor,generic} from './task-intents.mjs?v=20261224-next';
import {inventory} from './work-inventory.mjs?v=20261224-next';
import { tasks as curatedTasks } from '../content/task-portfolio.mjs?v=1220';
import { quickTasks } from '../content/resume-profile.mjs';

const training = /(?:训练|调优|training|train(?:ing)?|fine[- ]?tun\w*).{0,20}(?:召回|排序|retriev\w*|rank\w*)|(?:召回|排序|retriev\w*|rank\w*).{0,20}(?:训练|调优|training|fine[- ]?tun\w*)/i;
const tools=new Map(inventory.filter(t=>t.url).map(t=>[t.id,t.url]));
const tasks=catalogTasks(curatedTasks).map(task=>['growth','pricing','filing'].includes(task.id)
  ?{...task,url:tools.get(task.id)||task.url}:task);
tasks.push({id:'education',name:['两项毕业设计','Two research projects'],title:['讲清复杂原理','Explain complex ideas'],kind:['交互演示','Interactive research'],url:'/#education',words:'技术原理 技术科普 可视化演示',desc:['跟随动作理解姿态监测，再从一笔订单看懂买卖力量的变化。','Explore movement sensing and watch how an order changes buying and selling pressure.']});
const byId = new Map(tasks.map(task => [task.id,task]));
export function lookup(input) {
  const found=new Map(), missing=[], limitations=[],gaps=[];
  const source=input.trim().slice(0,12000);
  const clauses=requirements(source);
  const parts=clauses.map(part=>({part,intent:intentFor(part)}));
  // A lifecycle brief can mention acquisition or retention without asking for a subsidy.
  const lifecycle=/\bgrowth\b|增长/i.test(source) &&
    !/\b(?:subsid(?:y|ies)|incentives?|coupons?)\b|优惠券|激励|补贴/i.test(source);
  function record(task,part,score,reason) {
    const hit=found.get(task.id)??{task,parts:new Set(),best:0,primary:0,matches:0};
    hit.parts.add(part);hit.best=Math.max(hit.best,score);
    if(reason!=='related')hit.matches++;
    if(reason==='first')hit.primary++;
    found.set(task.id,hit);
  }
  for(const [pos,{part,intent}] of parts.entries()){
    if(training.test(part))limitations.push(part);
    const quick=quickTasks.find(([,zh,en])=>containsKeyword(part,zh)||containsKeyword(part,en));
    const precise=tasks.find(t=>[...t.title,...t.name].some(label=>label.toLowerCase()===part.toLowerCase()));
    if(!quick&&!precise&&intent){
      if(!intent.gap&&parts.some(p=>p.intent?.gap)&&/^(?:优化|提升|提高|兼顾|改进|改善|关注|保障).{0,8}(?:留存|活跃|点击|增长)/.test(part))continue;
      if(intent.gap){if(!gaps.some(g=>g.label[0]===intent.gap[0]))gaps.push({part,label:intent.gap,neighbor:byId.get(intent.ids[0])});continue;}
      // A named task outranks a job label, a follow-up never displaces another primary.
      const score=intent.named?80:intent.role?6:60;
      intent.ids.forEach((id,i)=>{
        const task=byId.get(id);
        if(task)record(task,part,score-i*10-pos/100,intent.role?'related':i===0?'first':'related');
      });
      continue;
    }
    if(!precise&&!quick&&parts.some(p=>p.intent?.gap)&&!intent&&!/(?:评测|留存实验|补贴|财报|超时|订阅|套餐|跨语言|同款|折扣卡)/.test(part))continue;
    const hits=tasks.map(task=>{
      const words=task.words.split(' ').filter(w=>{
        if(generic.has(w.toLowerCase()))return false;
        // The food-ordering case owns "recommendations" in the older index.
        // Require its domain so a generic English query cannot return a meal.
        if(task.id==='family' && w==='recommendations' && !/\b(?:meals?|food|dishes|menus?|products?|basket|family)\b/i.test(part))return false;
        if(w==='designs' && part.toLowerCase()!=='designs')return false;
        return containsKeyword(part,w.replaceAll('_',' '));
      });
      let score=words.reduce((n,w)=>n+Math.min(8,w.length),0);
      if(lifecycle && task.id==='growth' && /\b(?:acquisition|activation|retention)\b|获客|激活|留存/i.test(part))score+=8;
      if(precise===task||task.title.some(t=>containsKeyword(part,t))||quick?.[0]===task.id)score+=80;
      if(score && task.owner && !(lifecycle && task.id==='subsidy'))score+=2;
      return {task,score};
    }).filter(hit=>hit.score).sort((a,b)=>b.score-a.score);
    if(!hits.length){missing.push(part);continue;}
    hits.forEach(({task,score},i)=>record(task,part,score,i===0?'first':'direct'));
    const first=hits[0].task;
    const independent=objects.find(o=>o.evidence===first.id);
    if(independent)record(byId.get('studio-'+independent.folder),part,hits[0].score-0.05,'related');
    if(first.related)record(byId.get(first.related),part,hits[0].score-0.1,'related');
    if(quick?.[0]==='subscription')for(const id of ['premium','membership'])record(byId.get(id),part,2,'related');
  }
  // Break ties by coverage of distinct clauses. A related example is not a direct hit.
  // Repeated lifecycle labels should not outvote an explicit incentive task.
  const incentive=found.get('subsidy');
  if(incentive?.primary && /\b(?:incentives?|subsid(?:y|ies))\b/i.test(source)){
    const growth=found.get('growth');
    if(growth && [...growth.parts].every(p=>/^(?:user )?(?:growth|activation|retention|onboarding)$/i.test(p))){
      growth.primary=0;
    }
  }
  const items=[...found.values()].sort((a,b)=>b.primary-a.primary||
    b.matches-a.matches||b.best-a.best).slice(0,3)
    .map(hit=>({...hit,parts:[...hit.parts]}));
  return {items,missing,limitations,gaps};
}
