import test from 'node:test';
import assert from 'node:assert/strict';
import {themes,intents} from '../themes.js';
import {artworkLayout,artworkDefault,ARTBOARDS,posterPalette} from '../artwork.js';
import {DIRECTIONS} from '../studio-directions.js';
import {BASE} from '../engine.js';
import {formats,compose,materialCopy} from '../materials.js';
import {diagnose} from '../curator.js';
globalThis.document={documentElement:{lang:'zh'}};
const make=(artDirection,format,details)=>({artwork:{...artworkDefault(),format,details},canvas:{...BASE,artDirection}});
test('all original briefs fit each direction, poster size and companion piece in both languages',()=>{
 assert.equal(Object.keys(DIRECTIONS).length,12);
 assert.equal(Object.keys(formats).length,6);
 assert.equal(new Set(intents.flatMap(i=>i[2])).size,12);
 for(const lang of ['zh','en']){
  document.documentElement.lang=lang;
  assert.equal(themes().length,24);
  for(const {copy,details} of themes())for(const id of Object.keys(DIRECTIONS)){
   for(const format of Object.keys(ARTBOARDS)){
    const l=artworkLayout(make(id,format,details),copy);
    assert.ok(l.ok,[lang,id,format,copy[1],l.issues].join('/'));
   }
   const r=make(id,'portrait',details);
   for(const key of Object.keys(formats)){
    const {svg,problems}=compose(r,key,materialCopy(key,copy,r.artwork));
    assert.deepEqual(problems,[],[lang,id,key,copy[1],problems].join('/'));
    assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
   }
   const [paper,ink]=posterPalette(DIRECTIONS[id],{colorMood:'high_contrast'});
   assert.notEqual(paper,ink);
  }
 }
});
test('diagnostic and print proofs leave poster data intact and escape user text',()=>{
 const {copy,details}=themes()[0],room=make('typewave','portrait',details),before=JSON.stringify(room);
 assert.ok(diagnose(room,copy).next);
 const values=materialCopy('invite',copy,room.artwork);
 values[0]='<script>';
 const {svg}=compose(room,'invite',values);
 assert.ok(svg.includes('&lt;script&gt;')&&!svg.includes('<script>'));
 assert.ok(compose(room,'invite',['x'.repeat(320),...values.slice(1)]).problems.includes(0));
 assert.equal(JSON.stringify(room),before);
});
