import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.TEST_URL||'http://127.0.0.1:8953/tasteroom/';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const width of [390,1440,320,768]){
  const mobile=width<768;
  const p=await browser.newPage({viewport:{width,height:mobile?844:950},acceptDownloads:true,isMobile:mobile,hasTouch:mobile,reducedMotion:width===320?'reduce':'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
  const click=s=>p.locator(s).click();
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tasteroom-v1')));
  const snap=async name=>{
   if(process.env.EVIDENCE_DIR)await p.screenshot({path:process.env.EVIDENCE_DIR+width+'-'+name+'.jpg',quality:90});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),'overflow '+name);
  };
  const download=async button=>{
   const [item]=await Promise.all([p.waitForEvent('download'),click(button)]);
   return readFileSync(await item.path());
  };
  await p.goto(base+'?direction=swiss',{timeout:30000});
  await p.waitForSelector('#directionPreview svg');await snap('desk');
  if(mobile)await click('#mobileEdit');
  await p.fill('#editTitle','城市夜跑\n周五集合');
  await p.fill('#editSubtitle','面向所有初跑者，路线全程 3 公里。');
  assert.equal(await p.inputValue('#editFooter'),'');
  assert.equal(await p.inputValue('#editCategory'),'');
  if(mobile){
   await p.locator('#mobileBackCanvas').scrollIntoViewIfNeeded();
   await snap('editor');
   assert.notEqual(await p.locator('#mobileBackCanvas').evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
  }
  await click(mobile?'#mobileApply':'#updateContent');
  const canvas=()=>p.locator('#directionPreview').innerHTML();
  const night=await canvas();
  assert.match(night,/城市夜跑/);
  assert.doesNotMatch(night,/周末灵感计划|城市漫游/);
  await click('#secondPrint');
  await click('[data-brief="17"]');
  const print=await p.innerHTML('#briefPrint');
  assert.match(print,/少一步/);assert.doesNotMatch(print,/城市夜跑/);
  await click('[data-again="yes"]');await snap('talk');
  p.once('dialog',d=>d.dismiss());await click('#takeBrief');
  await click('#keepBrief');assert.equal(await canvas(),night);
  const before=await state();
  await click('#secondPrint');await click('[data-brief="17"]');await click('[data-again="yes"]');
  p.once('dialog',d=>d.accept());await click('#takeBrief');
  assert.equal(await canvas(),print);
  assert.deepEqual((await state()).memories,before.memories);
  await click('.format-menu>summary');const svg=await download('#exportPoster');
  assert.match(String(svg),/少一步/);assert.doesNotMatch(String(svg),/城市夜跑/);
  const png=await download('#exportPng');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[900,1200]);
  if(mobile)await click('#mobileEdit');
  await click('.event-details>summary');
  await p.fill('#editWhen','周二 15:00');
  await p.reload();await p.waitForSelector('#directionPreview svg');
  if(mobile)await click('#mobileEdit');
  await p.fill('#editTitle','自己的活动');
  assert.equal(await p.inputValue('#editWhen'),'周二 15:00');
  assert.equal(await p.inputValue('#editWhere'),'');
  if(mobile)await click('#mobileBackCanvas');
  await click('#secondPrint');await click('[data-brief="0"]');await p.keyboard.press('Escape');
  assert.equal(await p.inputValue('#editTitle'),'自己的活动');
  assert.equal(await canvas(),print);
  assert.deepEqual(errors,[]);console.log('PASS',width,'preview, optional metadata, export, cancel and reload');
  await p.close();
 }
}finally{await browser.close();}
