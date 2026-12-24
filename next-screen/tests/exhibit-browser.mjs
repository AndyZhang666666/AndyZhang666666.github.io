// Browser smoke test for a published site or a local preview. Does not submit any forms.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {rank, readEntry} from '../rank.mjs';
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base=new URL(process.argv[2]);
const browser=await chromium.launch({channel:'chrome'});
const widths=process.env.WS?.split(',').map(Number)||[320,360,390,768,820,1024,1280,1440];

async function test(width,index){
 const works=index%2===1;
 const lang=index%3===0?'en':'zh';
 const palette=['frost','copper','mist','indigo'][index%4];
 const page=await browser.newPage({viewport:{width,height:width<700?844:900},
  locale:'zh-CN',isMobile:width<700,hasTouch:width<700,
  reducedMotion:index%2?'reduce':'no-preference',acceptDownloads:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith(base.origin+'/')&&r.status()>=400)errors.push(r.status()+' '+r.url())});
 if(base.hostname==='127.0.0.1')await page.route('https://**/*',r=>r.abort());
 const q=s=>page.locator(s);
 const click=async s=>q(s).click();
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' overflows '+page.url());
 page.setDefaultTimeout(11000);
 try{
  await page.goto(new URL((works?'/works/':'/')+'?lang='+lang+'&palette='+palette+'#selected',base).href,{waitUntil:'domcontentloaded',timeout:40000});
  await q('[data-jump="next-screen"]').waitFor();
  await q('#showcaseDirection').waitFor({state:'attached'});
  const order=()=>q('[data-route-card]:not([hidden])').evaluateAll(ns=>ns.map(n=>n.dataset.routeCard));
  assert.deepEqual(await order(),['taste','trust','next-screen','bundles']);
  await click('[data-jump="next-screen"]');
  await q('[data-next-choice="excludeWatch"]:enabled').waitFor();
  const pictures=()=>q('[data-next-grid] li').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.nextId)));
  for(const choice of ['pauseTopic','muteAuthor','excludeWatch']){
    await click('[data-next-choice="'+choice+'"]');
    assert.deepEqual(await pictures(),rank(undefined,undefined,{choice}).top);
    await fit();
  }
  await click('[data-next-scene="regular"]');
  const state={choice:'excludeWatch',scenario:'regular',day:'today'};
  const same=async()=>assert.deepEqual(await pictures(),rank(undefined,undefined,state).top);
  await same();
  await click('[data-next-undo]');
  assert.deepEqual(await pictures(),[3,4,1,6,7,8]);
  await click('[data-next-scene="regular"]');
  for(const [tour,ids] of [['search',['menu','next-screen','rag','trust']],['growth',['bundles','first-flight','trust','taste']],['all',['taste','trust','next-screen','bundles']]]){
   await q('#showcaseDirection').selectOption(tour,{force:true});
   assert.deepEqual(await order(),ids);
  }
  await click('[data-jump="next-screen"]');
  await same();
  const enter='[data-selected-demo="next-screen"]';
  const href=new URL(await q(enter).getAttribute('href'),base);
  const policy=new URL(await q('[data-next-policy]').getAttribute('href'),base);
  assert.equal(policy.hash,'#policy');
  assert.deepEqual(readEntry(policy.search).state,state);
  assert.equal(href.pathname,'/next-screen/');
  assert.deepEqual(readEntry(href.search).state,state);
  assert.equal(href.searchParams.get('palette'),palette);
  assert.equal(href.searchParams.get('lang'),lang);
  await page.goto(href.href,{waitUntil:'domcontentloaded',timeout:40000});
  await q('[data-p=boost]').waitFor({state:'attached'});
  assert.deepEqual(await q('.feed .frame').evaluateAll(ns=>ns.map(n=>Number(n.dataset.id))),[1,2,3,5,4,6]);
  await fit();
  await click('#undo');
  assert.deepEqual(await q('.feed .frame').evaluateAll(ns=>ns.map(n=>Number(n.dataset.id))),[1,2,5,3,4,6]);
  await click('a[href="#policy"]');
  assert.match(await q('[data-p=cost]').innerText(),/15/);
  await click('[data-p-history=weekend]');
  assert.match(await q('[data-p=cost]').innerText(),/3/);
  await click('[data-p-pilot=weekend]');
  await click('[data-p=day]');
  assert.equal(await q('[data-p-pilot][aria-pressed=true]').count(),0);
  await click('[data-p=undo]');
  await click('[data-p-pilot=both]');
  await click('#language');
  assert.equal(await q('[data-p-pilot=both]').getAttribute('aria-pressed'),'true');
  await click('#policy summary');
  const [file]=await Promise.all([page.waitForEvent('download'),click('[data-p=report]')]);
  const report=await readFile(await file.path(),'utf8');
  assert.match(report,/Proposed test|我的试验提案/);
  assert.match(report,/15 (分|points)/);
  await click('[data-p=reset]');
  assert.equal(await q('[data-p-pilot][aria-pressed=true]').count(),0);
  await fit();
  assert.deepEqual(errors,[]);
  console.log('PASS',width,works?'works':'home',palette,lang);
 }catch(e){
  console.log('FAIL',width,page.url(),String(e.message).slice(0,300),errors.slice(0,2));
  throw e;
 }finally{await page.close()}
}
try{
 for (let i=0;i<widths.length;i+=3) {
  const results=await Promise.allSettled(widths.slice(i,i+3).map((w,j)=>test(w,i+j)));
  for (const r of results) if(r.status==='rejected') throw r.reason;
 }
}finally{await browser.close()}
