import {edition} from '../content/editions.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {directoryPage,taskFor,topicFor} from '../content/work-directory.mjs';
import {directoryHome} from '../content/directory-home.mjs';
import {renderHomeIntro} from './compose-resumes.mjs';
import {sectionRange} from '../content/section-range.mjs';
import {renderSelected,selected,exhibits} from '../content/showcase.mjs';
import {lookup} from '../assets/task-search.mjs';
import {inventory} from '../assets/work-inventory.mjs';
const data=JSON.parse(fs.readFileSync('data.json')),read=f=>fs.readFileSync(f,'utf8');
const home=read('index.html'),page=read('works/index.html');
const published=execFileSync('git',['show','c4d03be:index.html'],{encoding:'utf8'});
const old=sectionRange(published,'selected');
const expected=directoryHome(published.slice(0,old.start)+renderSelected(data)+published.slice(old.end),data.projects);
const originalPhoto='src="assets/gen/portrait-light.png" alt="" width="394" height="687"';
const printPortrait='src="assets/gen/portrait-cover.webp" alt="" width="688" height="1200"';
assert.ok(expected.includes(originalPhoto), 'Compare against the original cover photograph');
const reviewed=expected.replace(originalPhoto,printPortrait)
  .replace('href="jd.css?v=cv1"','href="jd.css?v=routes2"')
  .replace('src="jd.js?v=cv1"','src="jd.js?v=routes2"')
  .replace('href="assets/hero-paper.css?v=print1"','href="assets/hero-paper.css?v=print2"');
assert.equal(home,edition(renderHomeIntro(reviewed,data.about)),'All content outside the approved homepage edits stays pinned');
assert.equal(renderHomeIntro(home,data.about),home,'Regenerating the homepage introduction is idempotent');
const hero=home.slice(home.indexOf('<section id="top"'),home.indexOf('<!-- ============ ABOUT'));
for (const key of ['href="#selected" class="primary"','href="#jd"','https://github.com/AndyZhang666666','id="resumes"','tailored-soft.webp','/pixel.html','<!--studio-desk-->'])assert.ok(hero.includes(key),key);
assert.equal(read('pixel.html'),edition(home,'arcade'));
assert.equal(read('works/pixel.html'),edition(page,'arcade',true));
assert.equal(home,edition(home));
const aboutCopy=home.match(/<div class="about-main">([\s\S]*?)<\/div>/)[1];
const escapeHTML=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const paragraphs=[...aboutCopy.matchAll(/<p class="([^"]+)" data-zh="([^"]+)" data-en="([^"]+)">([^<]+)<\/p>/g)];
assert.deepEqual(paragraphs.map(m=>m.slice(1)),['lead','body','body2','body3'].map(key=>{
  const zh=escapeHTML(data.about[key]);
  return [key==='lead'?'about-lead':'about-body',zh,escapeHTML(data.about[key+'En']),zh];
}),'The visible paragraphs and both translations must match the existing profile');
assert.equal(execFileSync('git',['hash-object','assets/gen/portrait-cover.webp'],{encoding:'utf8'}).trim(),'92eebf1fdb37399861ab1e1f019884ca342f148c','Reuse the exact archived print portrait');
assert.equal(page,edition(directoryPage(data.projects)+'\n','folio',true));assert.deepEqual(inventory.map(p=>p.id),data.projects.map(p=>p.id));
assert.equal(new Set(data.projects.map(p=>p.id)).size,data.projects.length);
const released=JSON.parse(execFileSync('git',['show','c4d03be:data.json'],{encoding:'utf8'}));
for(const p of released.projects)assert.ok(inventory.some(row=>row.id===p.id),'Preserve released work: '+p.id);assert.equal((page.match(/class="work-row"/g)||[]).length,data.projects.length);
assert.ok(!home.includes('id="projectGrid"'));assert.ok(home.includes('href="/works/?topic=poker"'));
const tallies={};for(const p of data.projects){
  const topic=topicFor(p);tallies[topic]=(tallies[topic]||0)+1;
  const row=page.match(new RegExp('<article id="project-'+p.id+'"[^]*?</article>'))?.[0];assert.ok(row);
  if(p.url)assert.ok(row.includes('class="work-entry" href="'+p.url.replaceAll('&','&amp;')+'"'));
  if(p.github)assert.ok(row.includes(p.github));if(p.iterationUrl)assert.ok(row.includes(p.iterationUrl));
  assert.ok(row.includes(taskFor(p)[0]));assert.ok(row.includes('<details'));
  if(p.group==='cases')assert.ok(!row.includes('data-zh="打开工具"'));
}
for(const [topic,count] of Object.entries({ai:5,life:5,practice:3,poker:4,growth:4,strategy:2}))assert.ok(tallies[topic]>=count);
for(const s of selected)assert.ok(!home.match(new RegExp('id="project-'+s.project+'"')));
assert.deepEqual(lookup('扑克筹码管理模拟器').items[0].task.url,'/poker-bankroll-sim/');
assert.ok(lookup('套餐毛利').items.some(({task})=>task.url==='/bundle-lab/simulate/'));
const extra={id:'future-tool',name:'新作品',nameEn:'New work',subtitle:'核对条件',subtitleEn:'Check conditions',group:'main',category:'strategy',url:'/future/'};
assert.ok(directoryPage([...data.projects,extra]).includes('class="work-entry" href="/future/"'));
assert.ok(directoryPage([...data.projects,extra]).includes((data.projects.filter(p=>p.group==='main').length+1)+' 件产品实验'));
console.log('Directory verified against the published homepage, the '+data.projects.length+' canonical records, real routes, two task queries and a future addition.');

// Both pages carry the same sheets. Four open directly in each role order.
for(const html of [home,page]){
  assert.deepEqual([...html.matchAll(/<details class="print-sheet"[^>]+data-sheet="([^"]+)"/g)].map(m=>m[1]),['taste','trust','next-screen','bundles','rag','menu','first-flight']);
  assert.deepEqual([...html.matchAll(/data-route-card="([^"]+)"( hidden)?>/g)].filter(m=>!m[2]).map(m=>m[1]),['taste','trust','next-screen','bundles']);
  const ad=html.match(/<article id="selected-panel-first-flight"[^]*?<\/article>/)[0];
  assert.ok(ad.includes('href="/first-flight/#method"'));
  assert.ok(ad.includes('href="https://github.com/AndyZhang666666/AndyZhang666666.github.io/tree/main/first-flight"'));
  assert.ok(ad.includes('data-flight-edit')&&ad.includes('2 处须修复')&&ad.includes('¥59'));
  assert.ok(!ad.includes('project-menu-search'));
  for(const item of exhibits){
    assert.ok(html.includes('href="#print-'+item.id+'"'));
    assert.ok(html.includes('id="selected-panel-'+item.id+'"'));
  }
}
const proof=page.match(/<article id="project-first-flight"[^]*?<\/article>/)[0];
assert.ok(proof.includes('data-topic="growth"'));
assert.deepEqual([...proof.matchAll(/data-src="([^"]+)"/g)].map(m=>m[1]),['/first-flight/art/proof.jpg','/first-flight/art/ledger.jpg']);
assert.ok(!page.includes('id="desktop-proof"'));
assert.equal((page.match(/<details class="work-drawer"/g)||[]).length,data.projects.length);
const feedRow=page.match(/<article id="project-next-screen"[^]*?<\/article>/)[0];
assert.ok(feedRow.includes('data-topic="strategy" data-topics="strategy life"'));
assert.ok(feedRow.includes('data-en="Adjust this feed"'));
assert.deepEqual([...feedRow.matchAll(/<img data-src="([^"]+)"/g)].map(m=>m[1]),[
  '/next-screen/screens/weekend.webp','/next-screen/screens/regular.webp','/next-screen/screens/policy.webp'
]);
assert.ok(feedRow.includes('href="/next-screen/#policy"'));
for(const url of ['/next-screen/','/next-screen/#method','https://github.com/AndyZhang666666/AndyZhang666666.github.io/tree/main/next-screen']){
  assert.ok(feedRow.includes('href="'+url+'"'),url);
  assert.ok(home.includes('href="'+url+'"'),url);
}
assert.deepEqual([...page.matchAll(/<article id="project-([^"]+)"/g)].slice(0,8).map(row=>row[1]),
  ['decision-lab','taste','eval','next-screen','bundle','rag-lab','first-flight','menu-search']);
const bundleRow=page.match(/<article id="project-bundle"[^]*?<\/article>/)[0];
assert.equal((bundleRow.match(/class="reel-frame"/g)||[]).length,4);
assert.ok(bundleRow.includes('/assets/work/paths/bundle.jpg'));
assert.ok(bundleRow.includes('/assets/work/bundle-candidates.jpg'));
assert.ok(bundleRow.includes('/assets/work/bundle-ledger.jpg'));
for(const file of page.matchAll(/data-src="(\/[^"]+)"/g))assert.ok(fs.existsSync('.'+file[1]),file[1]);
console.log('Shared poster interactions, native drawers, source paths and the multi-view gallery verified.');
