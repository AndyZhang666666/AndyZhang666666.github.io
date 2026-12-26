import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.TEST_URL||'http://127.0.0.1:8918/tasteroom/';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const [width,lang,palette] of [[390,'zh','frost'],[1440,'en','copper'],[320,'en','indigo'],[768,'zh','mist']]){
  const p=await browser.newPage({viewport:{width,height:width<768?844:960},isMobile:width<768,hasTouch:width<768,reducedMotion:width===320?'reduce':'no-preference'});
  p.setDefaultTimeout(9000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tasteroom-v1')));
  const click=s=>p.locator(s).click();
  const snapshot=async label=>{
   await p.waitForTimeout(230);
   if(process.env.EVIDENCE_DIR)await p.screenshot({path:process.env.EVIDENCE_DIR+width+'-'+label+'.jpg',quality:88});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),label);
  };
  const get=async selector=>{
   const [download]=await Promise.all([p.waitForEvent('download'),click(selector)]);
   return readFileSync(await download.path());
  };
  await p.goto(base+'?v=1&direction=deconstructed&lang='+lang+'&palette='+palette,{timeout:45000});
  await p.waitForSelector('#directionPreview[data-style=deconstructed] svg');
  const main=()=>p.innerHTML('#directionPreview');
  if(width<768)await click('#mobileEdit');
  const title=lang==='zh'?'下一屏｜如何让推荐更懂你？':'The Next Six | What Should You See Next?';
  await p.fill('#editTitle',title);
  await p.fill('#editSubtitle',lang==='zh'?'看完一条露营视频，接下来呢？':'One camping video. How many should follow?');
  await click(width<768?'#mobileApply':'#updateContent');
  const regular=await main();
  await snapshot('title');
  await click('#cleanPrint');
  const clean=await main();
  assert.notEqual(clean,regular);
  assert.doesNotMatch(await p.innerText('#cleanPrint'),/去装饰字/);
  const marks=await p.locator('#directionPreview text').allTextContents();
  assert.doesNotMatch(marks.join(''),/T \/ R|FORM IN MOTION/);
  assert.equal((await state()).artwork.clean,true);
  await snapshot('clean');
  await click('.format-menu>summary');
  const svg=await get('#exportPoster');
  const png=await get('#exportPng');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[900,1200]);
  assert.ok(await p.evaluate(async ([visual,vector,encoded])=>{
    const raster=async data=>{
      const c=document.createElement('canvas');c.width=900;c.height=1200;
      const g=c.getContext('2d'),im=new Image();
      im.src=data;await im.decode();g.drawImage(im,0,0);
      return g.getImageData(0,0,900,1200).data;
    };
    const images=await Promise.all([
      ...[visual,vector].map(s=>raster('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s))),
      raster('data:image/png;base64,'+encoded)
    ]);
    return images[0].every((x,i)=>x===images[1][i]&&x===images[2][i]);
  },[clean,svg.toString(),png.toString('base64')]),'all exported pixels must match the proof');
  await click('#cleanPrint');assert.equal(await main(),regular);
  await click('#startComparison');await click('[data-comparison-side=b]');
  await click('#saveForLater summary');await click('[data-comparison-scope=current]');
  const before=await state(),source=await main();
  assert.equal(before.memories.filter(m=>m.status==='active').length,1);
  const entry=await p.locator('#trialNextBrief').boundingBox();
  assert.ok(entry.y>=0 && entry.y+entry.height<=p.viewportSize().height,'second brief is on screen');
  await click('#trialNextBrief');
  assert.equal(await p.getAttribute('[data-brief="17"]','aria-pressed'),'true');
  const one=await p.innerHTML('#briefPrint');
  await click('[data-carry=some]');
  assert.equal(await p.getAttribute('[data-keep=typography]','aria-pressed'),'true');
  const two=await p.innerHTML('#briefPrint');
  await snapshot('partial');
  await click('[data-keep=typography]');
  assert.notEqual(await p.innerHTML('#briefPrint'),two);
  await click('[data-carry=fresh]');
  const three=await p.innerHTML('#briefPrint');
  assert.equal(new Set([one,two,three]).size,3);
  assert.deepEqual((await state()).memories,before.memories);
  await click('[data-again=yes]');
  p.once('dialog',d=>d.accept());await click('#takeBrief');
  assert.equal(await main(),three);
  assert.equal((await state()).context,'work');
  assert.deepEqual((await state()).memories,before.memories);
  p.once('dialog',d=>d.accept());await click('#returnPrint');
  assert.equal(await main(),source);
  assert.equal((await state()).context,'personal');
  assert.deepEqual((await state()).memories,before.memories);
  await click('#showBrain');await click('#undoMemory');await click('#closeMemory');
  assert.equal((await state()).memories.filter(m=>m.status==='active').length,0);
  assert.equal(await main(),source);
  assert.deepEqual(errors,[]);await p.close();
  console.log('PASS',width,lang,palette,'clean SVG/PNG pixels, change of purpose, original and consent undo');
 }
}finally{await browser.close()}
