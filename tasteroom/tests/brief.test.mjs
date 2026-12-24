import test from 'node:test';
import assert from 'node:assert/strict';
import {exampleIds, validateCopy, withBrief} from '../studio-state.js';
import {Room} from '../engine.js';
import {posterSvg} from '../experiments.js';
import {artworkDefault} from '../artwork.js';
import {themes} from '../themes.js';

test('only title and subtitle are required, sample cleanup never handles arbitrary IDs',()=>{
  assert.equal(validateCopy(['','城市夜跑','周五集合','']),null);
  assert.ok(validateCopy(['',' ', 'x','']));
  assert.ok(validateCopy(['','x', ' ','']));
  assert.deepEqual(exampleIds(['editCategory','editTitle','not-an-id','editWhen'],false),['editCategory','editWhen']);
  assert.deepEqual(exampleIds(undefined,false),[]);
  assert.deepEqual(exampleIds([],true),[]);
});

test('preview inherits the original layout, never its text, even with a custom draft',()=>{
  globalThis.document={documentElement:{lang:'zh'}};
  const r=new Room();
  r.artwork={...artworkDefault(),format:'square',details:{when:'周五 20:00',where:'公园入口',action:'集合'}};
  r.canvas.artDirection='swiss';
  r.draftContent=['','城市夜跑','周五集合',''];
  const original=JSON.stringify(r);
  for(const starter of themes()){
    const preview=withBrief(r,starter);
    const svg=posterSvg(preview,starter.copy);
    assert.doesNotMatch(svg,/城市夜跑|周五集合|公园入口/);
    assert.ok(svg.includes(starter.copy[1])&&svg.includes(starter.details.where));
    assert.equal(preview.artwork.format,'square');
    assert.deepEqual(preview.canvas,r.canvas);
    assert.equal(JSON.stringify(r),original);
  }
});
