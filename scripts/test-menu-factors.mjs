import assert from 'node:assert/strict';
import {originalQueries,dishes,search,searchFactors} from '../studio/menu/search.mjs';
import {holdout,isolated,readSplit} from '../studio/menu/split.mjs';
const ids=rows=>rows.map(r=>r.dish.id);
for(const {q,id} of [...originalQueries,...holdout]){
 assert.ok(dishes.some(d=>d.id===id));
 assert.deepEqual(searchFactors(dishes,q,{}),search(dishes,q,'alias'));
 assert.deepEqual(searchFactors(dishes,q,{expand:true,popular:true}),search(dishes,q,'wide'));
 for(const expand of [true,false]){
   const rank=popular=>ids(searchFactors(dishes,q,{expand,popular})).sort();
   assert.deepEqual(rank(false),rank(true),'Ranking must not change membership');
 }
}
assert.ok(holdout.every(h=>!originalQueries.some(q=>q.q.toLowerCase()===h.q.toLowerCase())));
for(const [extra,expand,popular,found,first] of [
 [false,false,false,18,18],[false,true,true,18,14],[false,true,false,18,18],[false,false,true,18,18],
 [true,false,false,5,5],[true,true,true,7,3],[true,true,false,7,6],[true,false,true,5,5]
]){
 const out=isolated({extra,expand,popular});assert.deepEqual([out.found,out.first],[found,first]);
 assert.equal(out.first-(extra?5:18),out.gained-out.lost);
}
assert.deepEqual(readSplit(new URLSearchParams('expand=0&popular=1&extra=1')),{expand:false,popular:true,extra:true});
assert.equal(readSplit(new URLSearchParams('expand=0&expand=1')).expand,true);
console.log('Passed 2x2 isolated search on the base and withheld menu queries');
