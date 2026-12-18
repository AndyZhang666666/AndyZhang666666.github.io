import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const url=process.env.TEST_URL||'http://127.0.0.1:8926/tasteroom/';
try{
  for (const [width,height,palette] of [[390,844,'frost'],[1440,900,'copper'],[768,900,'indigo'],[360,720,'mist']]){
    const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(12000);
    await p.goto(url+'?direction=swiss&palette='+palette);
    await p.waitForSelector('#directionPreview>svg');
    const check=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
    await check();
    assert.equal(await p.locator('html').getAttribute('data-palette'),palette);
    assert.match(await p.getAttribute('.context-row a','href'),/\/works\/.*#project-taste$/);
    const memories=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tasteroom-v1')).memories);
    const before=await memories();
    const canvas=()=>p.innerHTML('#directionPreview');
    const initial=await canvas();
    await p.click('#openPractice');
    for (const step of await p.locator('#practiceSteps button').all())await step.click();
    assert.equal(await p.locator('#practiceSteps [aria-pressed=true]').count(),3);
    await p.keyboard.press('Escape');
    assert.equal(await canvas(),initial);
    await p.focus('#startComparison');await p.keyboard.press('Enter');
    await p.click('#lookCloser button');
    assert.equal(await p.innerText('#detailProof span:first-of-type'),'美');
    for(const d of ['layoutDensity','alignment','decorElements','colorMood','artDirection','typography']){
      await p.selectOption('#comparisonDimension',d);
      await p.click('#lookCloser button');
      if(['layoutDensity','alignment'].includes(d))assert.equal(await p.locator('.trim-guide:visible').count(),2);
      await check();
    }
    await p.click('[data-comparison-side=b]');
    assert.ok(await p.isVisible('#lessonReason'));
    assert.ok(await p.isVisible('#directionPreview>svg'));
    await p.click('#backToComparison');
    await p.click('#skipComparison');
    assert.equal(await canvas(),initial);
    const request='想要更有电影感，别太像工作汇报';
    await p.fill('#input',request);await p.press('#input','Enter');
    await p.waitForSelector('#feedbackHintChoices svg');
    assert.equal(await p.inputValue('#input'),request);
    assert.equal(await canvas(),initial);
    await p.click('[data-intent-index="0"]');
    assert.equal(await p.getAttribute('#directionPreview','data-style'),'risograph');
    const proof=await canvas();
    await p.click('#tryInk');await p.focus('#inkOffset');await p.keyboard.press('Home');
    assert.equal(await p.getAttribute('#inkDisc','cx'),'94');await p.keyboard.press('Escape');
    assert.equal(await canvas(),proof);
    assert.deepEqual(await memories(),before);
    await p.click('.context-row button');
    assert.equal(await p.innerText('#startComparison'),'Compare two posters →');
    await check();
    assert.deepEqual(errors,[]);
    console.log('PASS',width,palette);
    await p.close();
  }
}finally{await browser.close();}
