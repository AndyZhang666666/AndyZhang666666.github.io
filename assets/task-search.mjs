import {objects} from '../content/studio-objects.mjs';
import { containsKeyword, requirements } from './evidence-core.mjs';
import {catalogTasks} from '../content/task-inventory.mjs?v=routes2';
import { tasks as curatedTasks } from '../content/task-portfolio.mjs?v=cv1';
import { quickTasks } from '../content/resume-profile.mjs';

const training = /(?:训练|调优|training|train(?:ing)?|fine[- ]?tun\w*).{0,20}(?:召回|排序|retriev\w*|rank\w*)|(?:召回|排序|retriev\w*|rank\w*).{0,20}(?:训练|调优|training|fine[- ]?tun\w*)/i;
const tasks=catalogTasks(curatedTasks);
const byId = new Map(tasks.map(task => [task.id,task]));
export function lookup(input) {
  const found=new Map(), missing=[], limitations=[];
  const query=input.trim().slice(0,12000);
  // A lifecycle brief can mention acquisition or retention without asking for a subsidy.
  const lifecycle=/\bgrowth\b|增长/i.test(query) &&
    !/\b(?:subsid(?:y|ies)|incentives?|coupons?)\b|优惠券|激励|补贴/i.test(query);
  function record(task,part,score,reason) {
    const hit=found.get(task.id)??{task,parts:new Set(),best:0,primary:0,matches:0};
    hit.parts.add(part);hit.best=Math.max(hit.best,score);
    if(reason!=='related')hit.matches++;
    if(reason==='first')hit.primary++;
    found.set(task.id,hit);
  }
  for(const part of requirements(query)){
    if(training.test(part))limitations.push(part);
    const quick=quickTasks.find(([,zh,en])=>containsKeyword(part,zh)||containsKeyword(part,en));
    const hits=tasks.map(task=>{
      const words=task.words.split(' ').filter(w=>{
        if(w==='designs' && part.toLowerCase()!=='designs')return false;
        return containsKeyword(part,w.replaceAll('_',' '));
      });
      let score=words.reduce((n,w)=>n+Math.min(8,w.length),0);
      if(lifecycle && task.id==='growth' && /\b(?:acquisition|activation|retention)\b|获客|激活|留存/i.test(part))score+=8;
      if(task.title.some(t=>containsKeyword(part,t))||quick?.[0]===task.id)score+=80;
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
  const items=[...found.values()].sort((a,b)=>b.primary-a.primary||
    b.matches-a.matches||b.best-a.best).slice(0,3)
    .map(hit=>({...hit,parts:[...hit.parts]}));
  return {items,missing,limitations};
}
