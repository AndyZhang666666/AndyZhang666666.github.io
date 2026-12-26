import test from 'node:test';
import assert from 'node:assert/strict';
import {rank} from '../rank.mjs';
import {sample} from '../scenes.mjs';
import {experiment,startingTrial,presets} from '../trial-model.mjs';
import {control,initial,comparePolicy} from '../policy-model.mjs';
test('feedback mirrors the original feed and never scores unlabeled posts',()=>{
 for(const scenario of ['regular','weekend'])for(const {choice} of presets)for(const day of sample.clock){
   const s={scenario,choice,day};
   const r=experiment(s,{});
   assert.deepEqual(r.b,rank(sample.items,sample.event,s).top);
   assert.equal(r.b.length,6);
   assert.deepEqual(r.right,{hits:[],misses:[],unwanted:[]});
   assert.equal(experiment(s,{},[],control).same,true);
 }
});
test('do not confuse an unwanted camping post with wanted photography',()=>{
 const s=presets[3], marks={2:-1,4:1,7:1,8:-1};
 const r=experiment(s,marks);
 assert.deepEqual(r.collateral,[4]);
 assert.deepEqual(r.avoided,[2]);
 assert.deepEqual(r.recovered,[7]);
 assert.deepEqual(r.introduced,[8]);
 assert.deepEqual(r.right.misses,[4]);
 assert.equal(experiment({...presets[1],day:'tomorrow'},marks).same,true);
 assert.equal(experiment({...presets[0],scenario:'regular'},marks).same,false);
});
test('sequence, policy and history stay reproducible with and without feedback',()=>{
 const events=['skip','day','save'];
 const {state,policy}=startingTrial(presets[2]);
 const r=experiment(state,{},events,policy);
 assert.deepEqual(r.b,comparePolicy('regular',initial,events).b.posts.map(p=>p.id));
 assert.throws(()=>experiment(state,{},Array(7).fill('day')));
 assert.deepEqual(experiment(presets[1],{},events,initial).b.filter(id=>[1,2,5].includes(id)),[]);
 assert.deepEqual(experiment(presets[3],{},events,initial).b.filter(id=>[2,4].includes(id)),[]);
 assert.notDeepEqual(experiment(presets[0],{},['save']).b,experiment(presets[0],{}).b);
});
