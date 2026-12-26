import test from 'node:test';
import assert from 'node:assert/strict';
import {Room} from '../engine.js';
import {artworkDefault} from '../artwork.js';
import {carryProof,describeProof} from '../carry.js';
import {posterSvg} from '../experiments.js';
import {themes} from '../themes.js';

globalThis.document={documentElement:{lang:'zh'}};
function studio(){
 const room=new Room();
 room.round=2;
 room.artwork={...artworkDefault(),clean:true};
 room.canvas.artDirection='deconstructed';
 room.canvas.typography='editorial_serif';
 room.posterSettings.titleScale=.85;
 room.upsert('typography','editorial_serif','explicit','personal','private');
 room.upsert('colorMood','monochrome','explicit','global','all');
 room.upsert('colorMood','high_contrast','explicit','work','work');
 room.upsert('layoutDensity','airy','implicit','work','unconfirmed');
 return room;
}
test('carry a design, apply a subset or reset without granting permissions',()=>{
 const room=studio(),original=JSON.stringify(room);
 const target=themes()[17],modes=['all','some','fresh'].map(m=>carryProof(room,target,'work',m,new Set(['typography'])));
 const [all,some,fresh]=modes;
 assert.deepEqual(all.view.canvas,room.canvas);
 assert.deepEqual(all.view.posterSettings,room.posterSettings);
 assert.equal(some.view.canvas.artDirection,'swiss');
 assert.equal(some.view.canvas.typography,'editorial_serif');
 assert.equal(some.sources.typography,'original');
 assert.equal(some.view.canvas.colorMood,'high_contrast');
 assert.equal(some.sources.colorMood,'work');
 assert.equal(some.view.canvas.layoutDensity,'balanced');
 assert.equal(fresh.view.canvas.typography,'rational_sans');
 assert.equal(fresh.view.canvas.colorMood,'monochrome');
 assert.equal(fresh.exceptions[0].value,'high_contrast');
 assert.equal(fresh.outside[0].scope,'personal');
 assert.equal(new Set(modes.map(({view})=>posterSvg(view,target.copy))).size,3);
 for(const proof of modes){
  assert.deepEqual(proof.view.draftContent,target.copy);
  assert.deepEqual(proof.view.artwork.details,target.details);
  assert.equal(proof.view.artwork.clean,true);
  assert.equal(proof.view.context,'work');
  assert.doesNotMatch(describeProof(proof).join(' '),/private|unconfirmed/);
 }
 assert.equal(JSON.stringify(room),original);
});
test('source exception can travel once but is never silently promoted to a new rule',()=>{
 const room=studio();
 room.canvas.typography='mono_tech';
 const partial=carryProof(room,themes()[0],'personal','some',new Set(['typography']));
 assert.equal(partial.view.canvas.typography,'mono_tech');
 assert.equal(partial.sources.colorMood,'global');
 assert.equal(partial.exceptions[0].value,'editorial_serif');
 assert.equal(room.effective().find(m=>m.dimension==='typography').preference,'editorial_serif');
});
