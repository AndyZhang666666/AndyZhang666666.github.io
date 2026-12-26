import test from 'node:test';
import assert from 'node:assert/strict';
import {ARTBOARDS,artworkDefault,artworkLayout,artworkSvg,packedArtwork,validArtwork} from '../artwork.js';
import {BASE} from '../engine.js';
import {DIRECTIONS} from '../studio-directions.js';
const room=(artDirection,format='portrait')=>({
 canvas:{...BASE,artDirection,decorElements:'bold_shapes'},
 artwork:{...artworkDefault(),format,details:{when:'12:30',where:'Studio 3',action:'Bring a friend'}}
});
const copy=['产品分享','下一屏｜如何让推荐更懂你？','每次停留都是一种兴趣吗？','Maker 01'];
const english='The Next Six | What Should You See Next?';

test('real headings respect words, series punctuation and explicit newlines',()=>{
 const draft=room('deconstructed');
 const layout=s=>artworkLayout(draft,['',s,copy[2],'']);
 const zh=layout(copy[1]);
 assert.equal(zh.title.join(''),copy[1]);
 assert.equal(zh.title[0],'下一屏｜');
 assert.ok(zh.title.every(s=>s.length>1&&!/^[，？！｜]/u.test(s)));
 assert.deepEqual(layout(english).title,['The Next Six |','What Should','You See Next?']);
 assert.deepEqual(layout('A\nB\nC').title,['A','B','C']);
 const token='Supercalifragilisticexpialidocious';
 const narrow=artworkLayout(room('folio'),['',token,'Caption','']);
 assert.ok(narrow.ok);
 assert.equal(narrow.title.join(''),token);
 const extended=room('swiss');
 extended.artwork.details.where='龙'.repeat(100);
 assert.equal(artworkLayout(extended,copy).ok,false);
});

test('clean print removes stock lettering and keeps the user copy, artwork, and round-trip flag',()=>{
 for(const [id,d] of Object.entries(DIRECTIONS))for(const size of Object.keys(ARTBOARDS)){
  const r=room(id,size);
  const before=artworkSvg(r,copy,d);
  assert.match(before,/T \/ R/);
  assert.doesNotMatch(before,/textLength=/);
  r.artwork.clean=true;
  const clean=artworkSvg(r,copy,d);
  assert.doesNotMatch(clean,/T \/ R|>WHEN<|>WHERE<|>JOIN<|>間<|>ED\.<|>\d\d \/ /);
  for(const value of ['产品分享','12:30','Studio 3','Bring a friend','Maker 01'])assert.ok(clean.includes('>'+value+'<'));
  assert.ok(packedArtwork(r.artwork).clean);
  assert.equal(validArtwork({...r.artwork,clean:'true'}),false);
  if(['deconstructed','editorial','typewave'].includes(id)){
   const nested=clean.match(/<svg style=[\s\S]*?<\/svg>/)?.[0]||'';
   assert.match(nested,/<path /);
   assert.doesNotMatch(nested,/<text /);
  }
 }
});

test('the separate portfolio thumbnail never inherits print preferences',()=>{
 const r=room('deconstructed');
 const render=()=>artworkSvg(r,copy,DIRECTIONS.deconstructed,{portfolio:true}).replace(/<metadata>.*?<\/metadata>/,'');
 const first=render();
 r.artwork.clean=true;
 assert.equal(render(),first);
});
