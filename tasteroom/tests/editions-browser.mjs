import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.EVIDENCE_DIR;
const base=process.env.TEST_URL||'http://127.0.0.1:8953/tasteroom/';
const b=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const width of [1440,390]){
  const p=await b.newPage({viewport:{width,height:width===390?844:960},acceptDownloads:true});
  p.setDefaultTimeout(6000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const click=s=>p.locator(s).click();
  const check=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)));
  await p.goto(base+'?v=1&direction=deco',{waitUntil:'domcontentloaded',timeout:25000});
  await p.waitForSelector('#directionPreview svg');
  assert.equal(await p.getAttribute('#directionPreview','data-style'),'deco');
  await click('#quickDirections');
  assert.equal(await p.locator('.direction-card').count(),12);
  await p.selectOption('#intentFilter','3');await check();
  assert.equal(await p.locator('.direction-card').count(),3);
  await click('[data-direction="cinema"]');
  await click('#pickTheme');await check();
  assert.equal(await p.locator('#themeProofs button>svg').count(),4);
  await p.selectOption('#subjects',{index:1});
  p.on('dialog',d=>d.accept());
  await click('[data-brief="4"]');
  assert.equal(await p.inputValue('#editTitle'),'午夜蓝调');
  const original=await p.innerHTML('#directionPreview');
  await click('#checkLayout');await check();await click('#useLayout');
  assert.notEqual(await p.innerHTML('#directionPreview'),original);
  await click('#restoreLens');
  assert.equal(await p.innerHTML('#directionPreview'),original);
  await click('#makeSet');
  for(const key of ['record','issue','social','invite','pass','hero']){
   await p.selectOption('#formatChoice',key);await check();
   if(key==='record')await p.locator('#pieceCopy input').first().fill('一次试印');
   const download=async button=>{
    // Space out user-initiated downloads to respect the browser burst limit.
    await p.waitForTimeout(350);
    const [d]=await Promise.all([p.waitForEvent('download',{timeout:12500}),click(button)]);return readFileSync(await d.path());
   };
   const png=await download('#saveBitmap');
   // Export resolution follows the viewBox even if CSS scales the preview.
   const dims=await p.locator('#pieceView>svg').evaluate(s=>[s.viewBox.baseVal.width,s.viewBox.baseVal.height]);
   assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],dims);
   const vector=await download('#saveVector');
   assert.ok(vector.toString().includes(key==='record'?'一次试印':'午夜蓝调'));
   if(out&&key==='invite')await p.screenshot({path:out+width+'-invite.jpg'});
  }
  await p.selectOption('#formatChoice','record');
  assert.equal(await p.locator('#pieceCopy input').first().inputValue(),'一次试印');
  await p.locator('#pieceCopy input').first().fill('长'.repeat(190));
  assert.ok(await p.isHidden('#saveVector'));
  await p.keyboard.press('Escape');assert.equal(await p.innerHTML('#directionPreview'),original);
  await check();assert.deepEqual(errors,[]);
  console.log('PASS 12 styles, themes, undo, 6 × PNG + SVG, invalid draft and isolation',width);
  await p.close();
 }
}finally{await b.close();}
