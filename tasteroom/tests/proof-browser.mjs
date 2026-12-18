import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.EVIDENCE_DIR;
if(out)mkdirSync(out,{recursive:true});
const base=process.env.TEST_URL||'http://127.0.0.1:8953/tasteroom/';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const [width,height,palette] of [[1366,768,'frost'],[390,844,'frost'],[360,740,'mist'],[768,1024,'indigo'],[1440,900,'copper']]){
  const en=width===1440;
  const p=await browser.newPage({viewport:{width,height},reducedMotion:width===360?'reduce':'no-preference'});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(4800);
  const click=s=>p.locator(s).click();
  const snap=async name=>{
    await p.waitForTimeout(245);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),'overflow '+name);
    if(out)await p.screenshot({path:out+width+'-'+name+'.jpg',quality:80});
  };
  const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tasteroom-v1')));
  const png=async selector=>{
    const wait=p.waitForEvent('download');await click(selector);
    const bytes=readFileSync(await (await wait).path());
    return [bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
  };
  await p.goto(base+'?palette='+palette+'&lang='+(en?'en':'zh'));
  await p.waitForSelector('#directionPreview svg');
  await snap('studio');
  const old=await data();
  await p.focus('#openLens');await p.keyboard.press('Enter');
  if(en)assert.equal(await p.textContent('#lensName'),'Design lens');
  for(const layer of ['grid','font','scale','colour','shape','margin']){
    await click('[data-layer='+layer+']');
    assert.equal(await p.locator('#plate svg [data-overlay]').count(),1);
    if(layer==='font'){await click('#zoomTitle');await click('#zoomTitle');}
    if(layer==='scale')await snap('scale');
  }
  await p.locator('#lensSlider').press('End');
  await click('#originalView');assert.equal(await p.locator('#plate [data-overlay]').count(),0);
  await click('#originalView');await snap('lens');
  await p.keyboard.press('Escape');
  assert.deepEqual(await data(),old);
  await click('#openLens');
  for(const layer of ['margin','colour','scale']){
    await click('[data-layer='+layer+']');
    await p.locator('#lensSlider').press('ArrowRight');
  }
  await click('#commitLens');
  assert.equal((await data()).posterSettings.contrastDelta,1);
  assert.equal(await p.locator('#directionPreview [data-overlay]').count(),0);
  await click('#restoreLens');assert.deepEqual((await data()).posterSettings,old.posterSettings);
  await click('#startComparison');await click('[data-comparison-side=b]');await click('#tryContexts');
  await click('[data-pick="1"]');await click('[data-scene="1"]');await click('[data-pick="0"]');
  assert.ok(await p.isHidden('#acceptTrial'));
  await p.selectOption('#campaignScope','personal');
  assert.ok(await p.isHidden('#acceptTrial'));
  await p.selectOption('#campaignScope','work');
  await click('[data-scene="2"]');await click('[data-pick="0"]');await snap('scenes');
  assert.deepEqual((await data()).memories,old.memories);
  assert.ok(await p.locator('#trialPair [aria-pressed=true]').evaluate(b=>{
    const style=getComputedStyle(b);
    return style.backgroundColor!==getComputedStyle(b.parentElement.querySelector('[aria-pressed=false]')).backgroundColor;
  }));
  await click('#acceptTrial');
  const saved=await data();
  assert.deepEqual(saved.draftCanvas,old.draftCanvas);
  for(const prop of ['draftContent','artwork','candidates','editorDraft'])assert.deepEqual(saved[prop],old[prop]);
  assert.equal(saved.memories.length,2);
  await click('#showBrain');await click('#openArchive');await snap('archive');
  assert.equal(await p.locator('#records button').count(),2);
  assert.deepEqual(await png('#archivePNG'),[1080,1100]);
  await p.locator('#records button').first().click();
  assert.equal(await p.locator('#records button').count(),1);
  await click('#undoArchive');assert.equal(await p.locator('#records button').count(),2);
  await p.keyboard.press('Escape');await p.reload();await p.waitForSelector('#openLens');
  assert.equal((await data()).memories.filter(m=>m.status==='active').length,2);
  if(width===1366){
    await click('#openLens');await p.locator('#lensSlider').press('End');await click('#commitLens');
    assert.deepEqual(await png('#exportPng'),[900,1200]);
    await click('.format-menu summary');
    const download=p.waitForEvent('download');await click('#exportPoster');
    const svg=readFileSync(await (await download).path(),'utf8');
    assert.ok(svg.includes('marginDelta')&&!svg.includes('data-overlay'));
    const counts=await p.evaluate(async()=>{
      const {Room}=await import('./engine.js'),{createComparison,paintedPair,applyComparison,DIMENSIONS}=await import('./experiments.js');
      const {DIRECTIONS}=await import('./studio-directions.js'),{artworkDefault,ARTBOARDS}=await import('./artwork.js');
      const {checkPaint}=await import('./paint.js');
      const canvas=document.createElement('canvas');
      canvas.getContext('2d').fillRect(0,0,120,120);
      const img={type:'image/png',id:'test',width:300,height:150,dataUrl:canvas.toDataURL()};
      const counts={different:0,same:0,blocked:0};
      for(const artDirection in DIRECTIONS)for(const format in ARTBOARDS)for(const image of [null,img]){
        const r=new Room();r.round=2;r.canvas.artDirection=artDirection;
        r.artwork={...artworkDefault(),format,image};r.draftContent=['Weekend','画一张海报','A weekend in town','Day 1'];
        for(const d in DIMENSIONS){
          const pair=createComparison(r,d),svgs=paintedPair(r,pair,r.draftContent);
          const state=await checkPaint(svgs);
          if(state==='unknown')throw Error('decode failed');
          counts[state]++;
          if(image&&d==='decorElements'&&state!=='same')throw Error('invisible ornament');
          if(state==='same'&&svgs[0]===svgs[1]){
            try{applyComparison(r,pair,'a','current');}catch{counts.blocked++;}
            if(r.memories.length)throw Error('false evidence');
          }
        }
      }
      return counts;
    });
    await p.reload();await p.waitForSelector('#openLens');
    assert.equal((await data()).posterSettings.marginDelta,3);
    const previous=await data();
    const buffer=Buffer.from(await p.evaluate(()=>{
      const c=document.createElement('canvas');
      c.getContext('2d').fillRect(0,0,300,150);
      return c.toDataURL().split(',')[1];
    }),'base64');
    await p.setInputFiles('#posterImage',{name:'study.png',mimeType:'image/png',buffer});
    await p.waitForSelector('#directionPreview image');
    await click('#startComparison');await p.selectOption('#comparisonDimension','decorElements');
    await p.waitForSelector('#nextVisible');
    assert.equal(await p.locator('[data-comparison-side]').count(),0);
    await click('#nextVisible');await p.waitForSelector('[data-comparison-side=b]');
    await click('#skipComparison');
    assert.deepEqual((await data()).memories,previous.memories);
    console.log(counts);assert.equal(counts.same+counts.different,432);assert.ok(counts.blocked>=36);
  }
  assert.deepEqual(errors,[]);console.log('PASS',width,palette);
  await p.close();
 }
}finally{await browser.close();}
