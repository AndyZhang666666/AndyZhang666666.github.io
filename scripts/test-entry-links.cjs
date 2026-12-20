// With the existing site preview running: node scripts/test-entry-links.cjs http://127.0.0.1:8860
// Requires Playwright and Chrome. No submissions, downloads or external requests.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = new URL(process.argv[2] || 'http://127.0.0.1:8860/');
assert(['127.0.0.1','localhost'].includes(root.hostname));
const targets = {contact:'#contact a[href^="mailto:"]', jd:'#jdInput', work:'#work h2', resumes:'#resumes a'};

async function tryDirections(p,en){
  const run = async text=>{
    await p.locator('#jdInput').fill(text);
    await p.locator('#jdRun').click();
  };
  const links=p.locator('#jdResult article a');
  const choices=p.locator('#jdResult .task-directions button');
  const expected=['/agent-bench/','/llm-output-eval/','/studio/script/','/growth-experiment-lab/','/bundle-lab/simulate/'];
  for(const [i,path] of expected.entries()){
    await run(en?'Product manager':'产品经理');
    assert.equal(await links.count(),0);
    assert.equal(await choices.count(),expected.length);
    await choices.nth(i).press('Enter');
    const first=links.first();
    const url=new URL(await first.getAttribute('href'),root);
    assert.equal(url.pathname,path);
    if(en && path!=='/growth-experiment-lab/')assert.equal(url.searchParams.get('lang'),'en');
    if(path==='/llm-output-eval/'){
      assert.equal(url.searchParams.get('sample'),'e06');
      assert.equal(url.searchParams.get('dimension'),'structure');
    }
    assert.ok(await first.evaluate(el=>document.activeElement===el));
    if(path==='/studio/script/')assert.match(await links.nth(1).getAttribute('href'),/^\/studio\/credits\//);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  }
  await run(en?'Agent rollback':'人工审批和版本回退');
  assert.match(await p.locator('#jdResult').innerText(),en?/does not undo/:/不会自动回滚/);
  await p.locator('#jdClear').click();
  assert.equal(await p.locator('#jdResult').isHidden(),true);
}

async function open(browser,width,hash,interrupt) {
  const p=await browser.newPage({viewport:{width,height:width<460?844:900},
    isMobile:width<460,hasTouch:width<460,serviceWorkers:'block'});
  const faults=[];
  p.on('pageerror',e=>faults.push(e.message));
  let release;
  const wait=interrupt?new Promise(resolve=>{release=resolve}):Promise.resolve();
  try{
    await p.addInitScript(()=>{
      document.addEventListener('portfolio:ready',()=>{ window.profileRendered=true },{once:true});
    });
    await p.route('**/*', async route=>{
      const u=new URL(route.request().url());
      if(u.origin!==root.origin)return route.abort();
      if(u.pathname.endsWith('/data.json'))await wait;
      return route.continue();
    });
    const url=new URL(root);
    if(width===768)url.search='?lang=en';
    url.hash=hash;
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    if(interrupt){
      // Move away before the late profile data is available.
      await p.keyboard.press('Home');
      await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      release();
    }
    await p.waitForFunction(()=>window.profileRendered,null,{timeout:8000});
    await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
    await p.waitForTimeout(850); // let a native smooth scroll finish too
    assert.deepEqual(faults,[]);
    const rect=await p.evaluate(sel=>{
      const el=document.querySelector(sel), box=el.getBoundingClientRect();
      return {top:box.top,bottom:box.bottom,nav:document.querySelector('nav').getBoundingClientRect().bottom,
        lang:document.documentElement.lang,y:scrollY,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth};
    },targets[hash]);
    if(interrupt)assert(rect.y<50,'A late anchor correction overrode the visitor');
    else assert(rect.top>=rect.nav-1&&rect.bottom<=rect.h+1,hash+' missed at '+width+' '+JSON.stringify(rect));
    assert.equal(rect.overflow,0);
    if(width===768)assert.equal(rect.lang,'en');
    if(hash==='jd'&&!interrupt)await tryDirections(p,width===768);
    assert.deepEqual(faults,[]);
    console.log('OK',width,hash,interrupt?'user kept control':rect.lang);
  }finally{release?.();await p.context().close()}
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
  try {
    for(const id of Object.keys(targets)){
      await Promise.all([1440,768,390].map(w=>open(browser,w,id,false)));
    }
    await open(browser,390,'jd',true);
    const reader=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
    try {
      await reader.route('**/*',r=>new URL(r.request().url()).origin===root.origin?r.continue():r.abort());
      for(const name of ['growth','agent-workflow']){
        await reader.goto(new URL('/cases/'+name+'/?lang=en',root).href);
        const title=reader.locator('h1').first();
        const english=await title.innerText();
        assert.match(english,/[a-zA-Z]{3,}/);
        assert.equal(await reader.locator('html').getAttribute('lang'),'en');
        await reader.locator('#langToggle').click();
        assert.match(await title.innerText(),/[\u4e00-\u9fff]/);
        await reader.locator('#langToggle').click();
        assert.equal(await title.innerText(),english);
      }
    }finally{await reader.context().close()}
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
