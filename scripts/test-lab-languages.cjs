// node scripts/test-lab-languages.cjs http://127.0.0.1:8860/
// Exercise the published UI in a local preview. Only read local files.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin = new URL(process.argv[2] || 'http://127.0.0.1:8860/').origin;
assert(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
const capture = process.env.LAB_CAPTURE;
const zh = /[\u4e00-\u9fff]/;
async function review(browser, width){
  const page = await browser.newPage({
    viewport:{width,height:width===390?844:900}, serviceWorkers:'block',
    reducedMotion:'reduce',isMobile:width<460,hasTouch:width<460
  });
  page.setDefaultTimeout(6000);
  const failures = [];
  page.on('pageerror',e=>failures.push(e.message));
  await page.route('**/*',route=>{
    const r = route.request();
    if (!['GET','HEAD'].includes(r.method()))failures.push(r.method()+' '+r.url());
    return new URL(r.url()).origin===origin && ['GET','HEAD'].includes(r.method()) ?
        route.continue() : route.abort();
  });
  const text = selector=>page.locator(selector).first().innerText();
  const toggle = async () => {
    const from = await page.locator('html').getAttribute('lang');
    await page.locator('.demo-context button').first().click();
    await page.waitForFunction(old=>document.documentElement.lang!==old,from);
  };
  async function check(key) {
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,key);
    if(capture)await page.screenshot({path:path.join(capture,`${key}-${width}.jpg`),quality:86});
  }
  async function controls(selectors){
    for(const selector of selectors){
      const label=(await text(selector)).trim();
      assert(label && !zh.test(label),selector+' · '+label);
    }
  }
  try{
    await page.goto(origin+'/agent-bench/?lang=en');
    await page.getByRole('button',{name:/Compare recoveries/}).waitFor();
    assert.match(await page.title(),/Agent Bench/);
    await controls(['.intro-note','.case-picks','#condition','#task-guide','#checkpoint','#play-status']);
    const originalTask=await text('#task');
    assert.match(originalTask,/T102.*售后组/);
    await check('ticket');
    await page.locator('#fork button.primary').click();
    await page.locator('#verdict .lesson').waitFor();
    await controls(['#verdict-title','.lesson','.recap-count','#checkpoint','.case-result','#step-label']);
    assert.match(await text('.recap-count'),/1 of 2 scripted runs/);
    const trace=await page.locator('#event-json').textContent();
    assert.match(trace,/已转给目标组/);
    await page.locator('#verdict').scrollIntoViewIfNeeded();
    await check('ticket-result');
    await toggle();
    assert.match(await text('.lesson'),/原操作/);
    assert.equal(await page.locator('#task-guide').isVisible(),false);
    assert.equal(await text('#task'),originalTask);
    await toggle();
    assert.equal(await page.locator('#event-json').textContent(),trace);
    assert.match(await text('.recap-count'),/1 of 2/);
    assert.equal(await text('#task'),originalTask);

    await page.goto(origin+'/rag-lab/?lang=en');
    await page.locator('#policyClause').filter({hasText:'14'}).waitFor();
    assert.match(await page.title(),/RAG Lab/);
    await check('policy');
    const settings=page.locator('#conditionSettings');
    // Mobile intentionally folds the panel. Verify the hint after opening it.
    if(!await settings.evaluate(el=>el.open))await settings.locator('summary').click();
    await controls(['.brand','#runScope','#answerNote','#answerHeadline','#scopeHint','#conditionsSummary']);
    const query=await page.locator('#question').inputValue();
    assert.match(query,/显示器/);
    const evidence=await text('#sources blockquote');
    assert.match(evidence,/14 天/);
    await toggle();
    assert.equal(await text('#sources blockquote'),evidence);
    assert.match(await text('#answerNote'),/原文/);
    await toggle();
    assert.equal(await page.locator('#question').inputValue(),query);
    // On wider screens the optional date trial marks the answer as stale.
    // The two cutover shortcuts below are present at every width.
    if(width>=768)for(const [date,days] of [['2026-05-01','30'],['2026-10-28','14']]){
      await page.locator('#dateTrial').click();
      await page.locator('#stale').waitFor();
      assert.equal(await page.locator('#date').inputValue(),date);
      await page.locator('#staleRerun').click();
      await page.locator('#policyClause').filter({hasText:days}).waitFor();
      assert.ok((await text('#runScope')).includes(date));
    }
    await page.locator('[data-cutover="2026-06-30"]').click();
    await page.locator('#policyClause').filter({hasText:'30'}).waitFor();
    assert.equal(await page.locator('#date').inputValue(),'2026-06-30');
    await controls(['#scopeDiff','#answerHeadline','#answerNote','#runScope']);
    assert.match(await text('#scopeDiff'),/Different evidence/);
    assert.match(await text('#sources blockquote'),/30 天/);
    await check('policy-previous');
    await toggle();
    assert.match(await text('#scopeDiff'),/适用引文/);
    await toggle();
    await page.locator('[data-cutover="2026-07-01"]').click();
    await page.locator('#policyClause').filter({hasText:'14'}).waitFor();
    assert.equal(await page.locator('#date').inputValue(),'2026-07-01');
    assert.equal(await text('#sources blockquote'),evidence);
    assert.equal(await page.locator('#question').inputValue(),query);
    assert.deepEqual(failures,[]);
    console.log('Passed at '+width+'px: bilingual replay, original trace and policy, 14 → 30 → 14, no writes.');
  }finally{await page.context().close()}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const width of [1440,390,768])await review(browser,width);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
