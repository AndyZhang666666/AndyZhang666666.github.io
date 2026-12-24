import test from 'node:test';
import assert from 'node:assert/strict';
import { sample } from '../scenes.mjs';
import { rank } from '../rank.mjs';
import { initial, control, steps, weight, maxBoost, comparePolicy } from '../policy-model.mjs';
import { explain, pilotNote } from '../policy.mjs';

const ids = rows => rows.map(r => r.id);
const sum = rows => rows.reduce((total,row) => total+row.score,0);

test('both histories reproduce the real demo baseline, including tie breaks', () => {
  for (const {key} of sample.scenarios) {
    const view = rank(sample.items,sample.event,{scenario:key});
    const {a,b} = comparePolicy(key,control);
    assert.deepEqual(ids(a.posts),view.top);
    assert.deepEqual(a,b);
    assert.deepEqual(a.posts.map(p => p.score), view.top.map(id => view.byId[id].score));
    const ignored = rank(sample.items,sample.event,{scenario:key,choice:'excludeWatch'});
    assert.deepEqual(ids(comparePolicy(key,{...control,boost:0}).b.posts),ignored.top);
  }
  // IDs 2 and 6 each score 90 with a four point boost.
  const {b} = comparePolicy('weekend',{...control,boost:4});
  assert(ids(b.posts).indexOf(2)<ids(b.posts).indexOf(6));
});

test('with a two-post cap, the same extra topic costs different points', () => {
  const {a,b,drop,add} = comparePolicy('weekend');
  assert.deepEqual(ids(b.posts),[1,2,3,4,6,7]);
  assert.deepEqual([a.camping,b.camping,a.topics,b.topics],[3,2,4,5]);
  assert.deepEqual(ids(drop),[5]);
  assert.deepEqual(ids(add),[7]);
  assert.equal(b.cost,3);
  assert.equal(comparePolicy('regular').b.cost,15);
});

test('different actions and event order affect the signal. Undo restores the prior lineup', () => {
  const actions = ['save','day'];
  const first = comparePolicy('weekend',initial,actions);
  assert.deepEqual(first.a.trace,[10,18,18]);
  assert.deepEqual(first.b.trace,[10,18,9]);
  assert.deepEqual(comparePolicy('weekend',initial,['day','save']).b.trace,[10,5,13]);
  actions.push('skip','skip','day');
  assert.equal(comparePolicy('weekend',initial,actions).b.bonus,(9-2*weight)/2);
  actions.splice(2);
  assert.deepEqual(comparePolicy('weekend',initial,actions),first);
  assert.equal(comparePolicy('weekend',{...initial,keep:0},actions).b.bonus,0);
});

test('quota losses use B’s uncapped ranks, never subtract different scoring rules', () => {
  for (const {key} of sample.scenarios) for (let boost=0;boost<=maxBoost;boost++)
    for (const keep of [0,50,100]) for (const limit of [1,2,control.limit])
      for (const actions of [[],['save','day','skip'],Array(steps).fill('day'),Array(steps).fill('save'),Array(steps).fill('skip')]) {
        const {a,b} = comparePolicy(key,{boost,keep,limit},actions);
        assert.equal(a.cost,0);
        assert.equal(b.posts.length,sample.topK);
        assert.equal(new Set(ids(b.posts)).size,sample.topK);
        assert.ok(b.camping<=limit);
        assert.ok(b.cost>=0);
        assert.equal(sum(b.unbounded)-sum(b.posts),b.cost);
        assert.equal(sum(b.cappedOut)-sum(b.promoted),b.cost);
        if (limit===control.limit) assert.equal(b.cost,0);
      }
});

test('reject malformed trials and keep a clean starting state', () => {
  for (const field of [{boost:-1},{boost:Infinity},{keep:90},{limit:0},{boost:0.1}]) {
    assert.throws(()=> comparePolicy('regular',{...initial,...field}),RangeError);
  }
  assert.throws(()=>comparePolicy('typo'),RangeError);
  assert.throws(()=>comparePolicy('weekend',control,['click']),RangeError);
  assert.throws(()=>comparePolicy('weekend',control,Array(steps+1).fill('save')),RangeError);
  assert.equal(comparePolicy('weekend').b.cost,3);
});

test('both language receipts use the selected settings and report both counterfactuals', () => {
  const zh=explain('weekend',initial,[],'zh');
  assert.match(zh.receipt,/05 露营 92 分 → 07 音乐 89 分/);
  assert.match(zh.receipt,/05 露营 104 分 → 07 音乐 89 分/);
  assert.match(zh.receipt,/模拟分无法衡量满意度/);
  const en=explain('regular',{...initial,boost:7},['skip','day'],'en');
  assert.match(en.receipt,/Watch \+7 → Skip camping −1 → Next day −0.5/);
  assert.match(en.receipt,/Frequent/);
  assert.match(en.receipt,/Occasional/);
  assert.match(en.receipt,/do not measure satisfaction/);
});

test('a pilot is a proposal scoped to the chosen cohort and actual changed results',()=>{
  const trial=explain('regular',initial,[],'zh');
  assert.match(pilotNote(trial,'weekend','zh'),/先让偶尔看的人试.*搜回露营/);
  assert.match(pilotNote(trial,'both','zh'),/两类分别试/);
  assert.match(pilotNote(trial,'hold','zh'),/保留 A/);
  const same=explain('weekend',control,[],'en');
  assert.match(pilotNote(same,'regular','en'),/same order/);
  assert.doesNotMatch(pilotNote(same,'regular','en'),/\p{Script=Han}/u);
});
