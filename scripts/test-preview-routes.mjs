import assert from 'node:assert/strict';
import fs from 'node:fs';
import {flightTrial} from '../assets/flight-try.mjs';
import {readEntry} from '../first-flight/rules.mjs';
import {nextTrial} from '../assets/next-screen-try.mjs';
import {readEntry as readFeedEntry} from '../next-screen/rank.mjs';
import {menuTrial} from '../assets/menu-try.mjs';
import {previewURL,perHundred} from '../assets/preview-entry.mjs';
import {simulateOne} from '../assets/demo-preview/bundle-model.mjs';
import {withoutPresentationQuery} from '../content/presentation-mode.mjs';

const url=(name,choice)=>new URL(previewURL(name,choice),'https://example.test');
const fields=(name,choice)=>Object.fromEntries(url(name,choice).searchParams);
const {candidate}=JSON.parse(fs.readFileSync(new URL('../assets/demo-preview/bundle-candidate.json',import.meta.url),'utf8'));
for(const [rate,amount] of [[0,-95.61],[.05,-76.40],[.12,-49.51],[.24,-3.40],[.25,.44],[.5,96.50],[1,288.61]]){
 const {marginLift}=simulateOne({...candidate,adoption:rate});
 assert.equal(perHundred(marginLift),Math.abs(amount).toFixed(2));
 assert.equal(Math.sign(marginLift),Math.sign(amount));
 assert.deepEqual(fields('bundles',rate),{v:'1',sample:'cola-rice',adoption:String(rate),discount:'0.12'});
}
for(const [scope,date,snapshot] of [['present','2026-10-28','baseline'],['historic','2026-06-30','baseline'],['revised','2026-10-28','revised'],['before','2020-01-01','baseline']]){
 assert.deepEqual(fields('rag',scope),{v:'1',sample:'monitor',role:'employee',date,snapshot});
}
for(const style of ['swiss','deconstructed','editorial','bauhaus','japanese','risograph']){
 assert.deepEqual(fields('taste',style),{direction:style});
}
const sample={v:'1',sample:'e06',dimension:'structure'};
assert.deepEqual(fields('trust'),sample);
for(const viewpoint of ['supported','unsupported','needs_context']){
 assert.deepEqual(fields('trust',viewpoint),{...sample,viewpoint});
}
for(const input of ['__proto__','constructor','typed text &note=other',null,undefined,NaN,-1,1.5,{}]){
 for(const id of ['trust','taste','bundles','rag','menu','first-flight','next-screen'])assert.equal(previewURL(id,input),previewURL(id));
}
assert.throws(()=>previewURL('unknown'));
assert.equal(previewURL('next-screen'),'/next-screen/');
assert.equal(previewURL('next-screen','excludeWatch&day=tomorrow'),'/next-screen/');
for(const [choice,top,count] of [
 ['original',[1,2,3,4,5,6],'3 / 6'],
 ['excludeWatch',[3,4,1,6,7,8],'3 → 1'],
 ['pauseTopic',[3,4,6,7,8,9],'3 → 0'],
 ['muteAuthor',[1,3,5,6,7,8],'3 → 2']
]){
 const entry=url('next-screen',choice);
 const {state,invalid,imported}=readFeedEntry(entry.search);
 assert.equal(entry.pathname,'/next-screen/');
 assert.equal(invalid,false);
 assert.equal(imported,choice!=='original');
 assert.deepEqual(state,{scenario:'weekend',choice,day:'today'});
 assert.deepEqual(fields('next-screen',choice),imported?{v:'1',scene:'weekend',choice,day:'today'}:{});
 const trial=nextTrial(state);
 assert.deepEqual(trial.frames.map(frame=>frame.id),top);
 assert.equal(trial.count,count);
}
for(const popular of [false,true]){
 const m=menuTrial(popular);
 assert.deepEqual([m.total,m.hit,m.top,m.rank],[18,18,popular?14:18,popular?2:1]);
 const location=url('menu',popular);
 assert.equal(location.hash,'#rule-lab');
 assert.deepEqual(fields('menu',popular),{v:'1',sample:'wrap',baseline:'alias',candidate:'wide',expand:'1',popular:popular?'1':'0',extra:'0'});
}
const ad='first-flight',draft=flightTrial(),edited=flightTrial('scoped');
assert.equal(previewURL(ad),'/first-flight/');
assert.deepEqual(draft.blocked.map(b=>b.code),['PROMISE','CROP']);
assert.equal(draft.price,'¥59');
assert.deepEqual(edited.blocked.map(b=>b.code),['CROP']);
assert.deepEqual(edited.warnings.map(w=>w.code),['MIXED']);
assert.deepEqual(fields(ad,'scoped'),{v:'1',sample:'paper',claim:'scoped',crop:'clipped',audience:'all'});
assert.deepEqual(readEntry(url(ad,'scoped').search).plan,{claim:'scoped',crop:'clipped',audience:'all',budgetFen:20000});
for(const input of ['scoped&review=1','all','safe','new',{claim:'scoped'},true]){
 assert.equal(previewURL(ad,input),'/first-flight/');
}
for(const tour of ['strategy','ai','growth']){
 const shared='https://example.test/?track=search&present=1&tour='+tour+'#selected';
 assert.equal(withoutPresentationQuery(shared),'https://example.test/?track=search#selected');
}
console.log('PASS: public preview handoffs including feed corrections and the unrepaired offer terms, signed per-100 results, search counterexample and tour exit');

const {centCheck}=await import('../assets/demo-preview/cent-check.mjs');
const defaultRate=Number(fields('bundles').adoption);
assert.equal(defaultRate,.25);
const result=centCheck({net:simulateOne({...candidate,adoption:defaultRate})});
assert.equal(result.flips,true);
assert.equal((result.before*100).toFixed(2),'0.44');
assert.equal((result.after*100).toFixed(2),'-0.56');
assert.equal(fields('bundles',24.9/100).adoption,'0.249');
assert.equal(centCheck(null),null);
for (const file of ['index.html','works/index.html','cases/bundles/index.html']) {
 const page=fs.readFileSync(file,'utf8');
 assert.ok(page.includes(previewURL('bundles').replaceAll('&','&amp;')),file);
}
console.log('PASS: case, previews and handoff share a 25% receipt and independent handling stress');

for(const scenario of ['regular','weekend'])for(const day of ['today','tomorrow']){
 for(const choice of ['original','muteAuthor','pauseTopic','excludeWatch']){
  const state={scenario,choice,day};
  const start=url('next-screen',{...state,note:'do not forward'});
  assert.ok(!start.search.includes('note'));
  const entry=readFeedEntry(start.search);
  assert.ok(entry.imported&&!entry.invalid);
  assert.deepEqual(entry.state,state);
  const trial=nextTrial(entry.state);
  assert.ok(trial.message.every(Boolean));
  const story=trial.histories.find(row=>row.key===scenario);
  assert.equal(story.after,trial.frames.filter(item=>item.topic==='camping').length);
  assert.deepEqual(story.positions,trial.frames.map(item=>item.topic==='camping'));
 }
}
assert.equal(previewURL('next-screen',{scenario:'regular',choice:'pauseTopic',day:'bad'}),'/next-screen/');

assert.deepEqual(fields('bundles',{rate:.25,fee:true}),{v:'1',sample:'cola-rice',discount:'0.12',adoption:'0.25',fee:'1'});
assert.deepEqual(fields('bundles',{rate:.5,fee:false}),fields('bundles',.5));
for (const input of [{rate:.25,fee:'1'},{rate:'0.25',fee:true},{rate:-1,fee:true}])assert.deepEqual(fields('bundles',input),fields('bundles'));
