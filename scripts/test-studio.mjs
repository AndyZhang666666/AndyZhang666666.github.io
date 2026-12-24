import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {search,compare,originalQueries,dishes,parseMenu,withMenuEdits,withQueryEdits} from '../studio/menu/search.mjs';
import {examples,createStory,revise,rows,scriptText} from '../studio/script/story.mjs';
import {wallet,quote,reserve,transition,advance,receipt,spentBy} from '../studio/credits/ledger.mjs';
import {depthAt,poseAt} from '../assets/research-instruments.mjs';
import {bookRows,highestWithdrawal} from '../assets/research-model.mjs';
import {objects} from '../content/studio-objects.mjs';
import {readProof,ticketHTML} from '../assets/cover-proof.mjs';
import {lookup} from '../assets/task-search.mjs';
import {initialMenu,menuResult,initialBill,billResult,sampleTicket} from '../assets/desk-samples.mjs';
const id=(q,r)=>search(dishes,q,r)[0]?.dish.id;
assert.equal(id('shawerma chicken wrap','literal'),undefined);
assert.equal(id('shawerma chicken wrap','alias'),'cw');
assert.notEqual(id('chicken shawarma wrap','wide'),id('chicken shawarma wrap','literal'));
const rejected=compare(dishes,originalQueries,'literal','wide').filter(row=>row.status==='lost');
assert.deepEqual(rejected.map(r=>r.q),['chicken shawarma wrap','beef shawarma wrap']);
const imported=parseMenu('Mushroom pita | mushroom pocket, portable mushroom');
assert.equal(search([...dishes,...imported],'mushroom pocket','alias')[0].dish.id,'user-0');
const update=parseMenu(dishes[0].en+' | local sandwich');
assert.equal(withMenuEdits(update).length,dishes.length);
assert.equal(search(withMenuEdits(update),'local sandwich','alias')[0].dish.id,dishes[0].id);
assert.equal(withQueryEdits(update).at(-1).id,dishes[0].id);
assert.throws(()=>parseMenu('Mushroom pita'));assert.throws(()=>parseMenu(''));
// The desk tickets must describe the exact search and wallet changes on screen.
for(const [rule,won,lost] of [['literal',0,0],['alias',3,0],['wide',0,4]]){
  const state={...initialMenu(),rule},outcome=menuResult(state);
  assert.deepEqual([outcome.won.length,outcome.lost.length],[won,lost]);
  assert.equal(outcome.first?.id,id(state.query,rule));
  assert.ok(sampleTicket('menu',state,false).includes('找回 '+won+' / 错排 '+lost));
}
const markupQuery='<untrusted-menu>';
const escapedTicket=sampleTicket('menu',{...initialMenu(),query:markupQuery},true);
assert.ok(escapedTicket.includes('&lt;untrusted-menu&gt;'));assert.ok(!escapedTicket.includes(markupQuery));
for(const [shot,late,returned,expired] of [[1,true,0,12],[2,true,6,6],[3,true,12,0],[1,false,12,0],[2,false,12,0],[3,false,12,0]]){
  const state={...initialBill(),step:2,shot,late},bill=billResult(state);
  const refunds=bill.events.reduce((n,e)=>n+(e.returnedGift||0)+(e.returnedPaid||0),0);
  assert.deepEqual([bill.held,bill.charged,refunds,bill.expired],[0,24,returned,expired]);
  assert.ok(sampleTicket('credits',state,true).includes('Shot '+shot+' · Returned '+returned+' credits, expired '+expired+' credits'));
}
let story=createStory(examples.zh.join('\n\n'),5,'阿禾','寄信人是林岚');
let flags=rows(story).filter(r=>r.conflict);assert.equal(flags.length,2);
let edit=revise(story,flags[0].key,'doubt','还不能确定。');
assert.match(scriptText(edit),/还不能确定/);assert.equal(rows(story).filter(r=>r.conflict).length,2);
edit=revise(edit,flags[1].key,'omit','');assert.equal(rows(edit).filter(r=>r.conflict).length,0);
assert.equal(rows(revise(story,flags[0].key,'clue','先看见了落款。')).filter(r=>r.conflict).length,1);
assert.throws(()=>createStory('一段',3,'角色','信息'));assert.throws(()=>revise(story,flags[0].key,'doubt',' '));
// The cover and the full editor must flag the same dialogue in either language.
for (const english of [false, true]) {
  const delayed = ['delay'];
  const preview = readProof(delayed, english);
  const keys = preview.marked.filter(line => line.conflict).map(line => line.key);
  assert.deepEqual(keys, flags.map(line => line.key));
  assert.equal(readProof([], english).pending, 0);
  const changes = [...delayed, ...keys];
  assert.equal(readProof(changes, english).pending, 0);
  const undone = changes.slice(0, -1);
  const partial = readProof(undone, english);
  assert.equal(partial.pending, 1);
  const ticket = ticketHTML(undone, english, 'https://andyzhang666666.github.io/studio/script/');
  assert.ok(ticket.includes(partial.story.edits[keys[0]].wording));
  assert.ok(ticket.includes(english ? '1 open · 1 revised' : '1 处待处理 · 1 处已改'));
  assert.deepEqual(preview.story.edits, {});
}
let w=wallet(),q=quote(w,'director',3,12);
assert.deepEqual([q.gift,q.paid,q.remaining],[18,18,60]);assert.deepEqual(quote(w,'editor',5,12).gates,['cap']);
w=reserve(w,'director',3,12,'first');assert.equal(reserve(w,'director',3,12,'first'),w);assert.throws(()=>reserve(w,'director',2,12,'first'));assert.deepEqual([w.gift,w.paid,spentBy(w,'director')],[0,72,36]);
let done=transition(w,'1-1','done');assert.equal(transition(done,'1-1','done'),done);
let expired=advance(done,'2026-11-25');expired=transition(expired,'1-2','failed');assert.equal(expired.log.at(-1).returnedPaid,6);assert.equal(expired.expired,6);
assert.equal(transition(expired,'1-2','failed'),expired);
let retry=transition(expired,'1-2','retry');assert.equal(retry.log.at(-1).attempt,2);
retry=transition(retry,'1-3','cancelled');retry=transition(retry,'1-2','done');
let ledger=receipt(retry);assert.equal(ledger.charged,24);assert.equal(ledger.held,0);assert.equal(ledger.available.paid+ledger.expired+ledger.charged,108);
assert.throws(()=>reserve(w,'editor',15,10));assert.throws(()=>advance(w,'2026-11-21'));assert.throws(()=>quote(w,'director',2.5,4));
assert.deepEqual([depthAt(0).bid,depthAt(37).bid,depthAt(37).spread],[38,1,.25]);assert.ok(depthAt(37).imbalance<depthAt(0).imbalance);assert.throws(()=>depthAt(38));
const referenceBook=bookRows(depthAt(0)),askWithdrawal=depthAt(50,'ask'),afterBook=bookRows(askWithdrawal);
assert.equal(askWithdrawal.ask,21);assert.equal(askWithdrawal.bid,38);assert.equal(askWithdrawal.spread,.25);
assert.ok(askWithdrawal.imbalance>0);assert.equal(highestWithdrawal('ask'),70);assert.throws(()=>depthAt(71,'ask'));
assert.equal(afterBook[9].totalAsk,referenceBook[9].totalAsk-50);assert.equal(afterBook[9].totalBid,referenceBook[9].totalBid);
assert.equal(afterBook[9].bidPrice,4997.75);assert.equal(afterBook[9].askPrice,5002.50);
assert.equal(poseAt(4).phase,'hold');assert.equal(poseAt(8).arm,0);
const data=JSON.parse(fs.readFileSync('data.json')),html=fs.readFileSync('index.html','utf8');
const beforeFlight=JSON.parse(execFileSync('git',['show','855e3f41b794df9749d44e7c40541140462e2df8:data.json'],{encoding:'utf8'}));
assert.equal(beforeFlight.projects.length,23);
const expectedIds=[...beforeFlight.projects.map(p=>p.id),'first-flight','next-screen'];
assert.deepEqual(data.projects.map(p=>p.id),expectedIds);
assert.equal(new Set(data.projects.map(p=>p.id)).size,expectedIds.length);
assert.equal(data.projects.filter(p=>p.id==='decision-lab').length,1);
for(const o of objects){assert.equal(fs.readFileSync('works/index.html','utf8').split('id="project-'+o.id+'"').length,2);assert.ok(html.includes('href="/assets/cv/'+o.cv+'.pdf"'));assert.ok(fs.existsSync('studio/'+o.folder+'/index.html'));}
assert.ok(lookup('改善跨语言搜索').items.some(h=>h.task.id==='studio-menu'));
console.log('Passed menu recovery and regression, scene edits, ledger conservation and expiry, research controls, three PDF routes and '+expectedIds.length+' distinct projects.');
