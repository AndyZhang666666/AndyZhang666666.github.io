import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.EVIDENCE_DIR;
const base=process.env.TEST_URL||'http://127.0.0.1:8953/tasteroom/';
const b=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const [width,palette] of [[390,'frost'],[1366,'copper'],[360,'indigo'],[768,'mist']]){
  const p=await b.newPage({viewport:{width,height:width===1366?820:844},reducedMotion:'reduce'});
  p.setDefaultTimeout(4800);
  await p.addInitScript(value=>localStorage.palette=value,palette);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const click=s=>p.locator(s).click();
  const check=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)));
  const shot=async name=>{if(out)await p.screenshot({path:out+width+'-'+name+'.jpg',animations:'disabled'});};
  await p.goto(base+'?v=1&direction=swiss',{waitUntil:'domcontentloaded',timeout:25000});
  await p.waitForSelector('#directionPreview>svg');
  await check();await shot('start');
  await click('#pickMood');await check();
  for(let i=0;i<6;i++){
   await click('[data-intent="'+i+'"]');
   assert.equal(await p.locator('#directionGallery .direction-card').count(),3);
   assert.ok((await p.innerText('#moodStory')).length>10);
   await check();
   if(i===3)await shot('mood');
  }
  await p.keyboard.press('Escape');
  assert.ok(await p.locator('#pickMood').evaluate(el=>el===document.activeElement));
  await click('#quickDirections');
  assert.equal(await p.locator('.direction-card').count(),12);
  await p.keyboard.press('Escape');
  await click('#pickMood');await click('[data-intent="3"]');await click('[data-direction="cinema"]');
  assert.equal(await p.getAttribute('#directionPreview','data-style'),'cinema');
  const original=await p.innerHTML('#directionPreview');
  await click('#checkLayout');await check();await shot('diagnosis');
  const buttons=p.locator('[data-trial]');
  assert.ok(await buttons.count()>=2);
  for(const button of await buttons.all()){
   await button.click();await check();
   assert.ok(await p.locator('.readings strong').count());
   assert.notEqual(await p.innerHTML('#trialPrint'),original);
  }
  await click('#keepLayout');assert.equal(await p.innerHTML('#directionPreview'),original);
  await click('#checkLayout');await click('#useLayout');
  assert.notEqual(await p.innerHTML('#directionPreview'),original);
  await click('#restoreLens');assert.equal(await p.innerHTML('#directionPreview'),original);
  assert.deepEqual(errors,[]);console.log('PASS',width,palette);
  await p.close();
 }
}finally{await b.close();}
