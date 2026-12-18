import test from 'node:test';
import assert from 'node:assert/strict';
import {Room,OPTIONS} from '../engine.js';
import {artworkDefault,artworkLayout,posterPalette} from '../artwork.js';
import {DIRECTIONS} from '../studio-directions.js';
import {createComparison,paintedPair,applyComparison,posterSvg} from '../experiments.js';
import {confirmedRules} from '../archive.js';
import {transferPlan} from '../transfer.js';

const copy=['Cinema','Sunday','A film and coffee','At the studio'];
function room(){
  const r=new Room();
  r.round=2;r.artwork=artworkDefault();r.canvas.artDirection='swiss';r.draftContent=copy;
  return r;
}
test('a v1 draft without continuous offsets retains identical output after recovery',()=>{
  const a=room(),b=room();
  b.restore(a.save());b.canvas={...a.canvas};
  assert.deepEqual(b.posterSettings,{titleScale:1,lineBreaks:'auto'});
  assert.equal(posterSvg(a,copy),posterSvg(b,copy));
  const original=artworkLayout(a,copy).pad;
  a.posterSettings.marginDelta=2;
  assert.equal(artworkLayout(a,copy).pad,original+18);
  assert.notDeepEqual(posterPalette(DIRECTIONS.swiss,a.canvas,{contrastDelta:12}),posterPalette(DIRECTIONS.swiss,a.canvas,{}));
  assert.equal(artworkLayout(b,copy).pad,original);
});
test('identical painted output cannot enter the evidence model',()=>{
  const r=room();
  r.artwork.image={id:'img',type:'image/png',width:10,height:10,dataUrl:'data:image/png;base64,AAAA'};
  const pair=createComparison(r,'decorElements'),[x,y]=paintedPair(r,pair,copy);
  assert.equal(x,y);
  assert.throws(()=>applyComparison(r,pair,'a','current'),/呈现相同/);
  assert.equal(r.memories.length,0);
});
test('only explicitly authorized active non-trial records enter the proof card',()=>{
  const r=room();
  r.upsert('layoutDensity','airy','implicit','work','private note');
  applyComparison(r,createComparison(r,'typography'),'b','once');
  assert.equal(confirmedRules(r).length,0);
  const m=r.upsert('typography','rational_sans','explicit','work','private note');
  assert.deepEqual(confirmedRules(r),[m]);
  m.status='overridden';assert.equal(confirmedRules(r).length,0);
});
test('all 18 distinct scope / dimension rules survive a dense v1 history',()=>{
  const r=room();
  for(let i=0;i<152;i++)r.upsert('typography','editorial_serif','explicit','work','test');
  for(const scope of ['work','personal','global'])for(const [key,values] of Object.entries(OPTIONS)){
    r.upsert(key,Object.keys(values)[0],'explicit',scope,'test');
  }
  const b=room();b.restore(r.save());
  assert.equal(b.memories.length,150);assert.equal(confirmedRules(b).length,18);
});
test('commercial choices require a scope and cannot silently replace a conflicting answer',()=>{
  globalThis.document={documentElement:{lang:'zh'}};
  try{
    const choices=['editorial_serif','rational_sans','rational_sans'];
    assert.ok(transferPlan(choices,'').error);
    assert.ok(transferPlan(choices,'personal').error);
    const {rules}=transferPlan(choices,'work');
    assert.equal(rules.size,2);
    assert.deepEqual(rules.get('work').sources,['event','work']);
  }finally{delete globalThis.document;}
});
