import {edition} from '../content/editions.mjs';
import {directoryHome} from '../content/directory-home.mjs';
import {syncProfile,renderHomeIntro} from './compose-resumes.mjs';
import {updateRoleLookup} from '../content/role-lookup.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {selected,renderSelected,bundleFixture} from '../content/showcase.mjs';
import {directions,studies} from '../content/editorial.mjs';
import {createTastePreview,posterContent} from '../assets/demo-preview/taste-session.mjs';
import {DIRECTIONS,directionSvg} from '../tasteroom/directions.js';
import {simulateOne,breakEvenAdoption} from '../assets/demo-preview/bundle-model.mjs';
import {rasterSize} from '../content/raster-size.mjs';
import {publicCovers,evalPublicCoverUrl,ragPublicCoverPath,fixedPublicCoverDimensions} from '../content/public-covers.mjs';
import {presentationCases,withPresentationQuery,withoutPresentationQuery} from '../content/presentation-mode.mjs';
import {enhancePortfolioV2} from '../content/portfolio-v2.mjs';
import {printCover,renderWorkdesk} from '../content/print-cover.mjs';
import {retrieveRun} from '../rag-lab/engine.mjs';
const read=p=>fs.readFileSync(p,'utf8'),hash=v=>createHash('sha256').update(v).digest('hex');
const baseline=JSON.parse(read('docs/verification/selected-depth-baseline-20261109.json'));
const base=process.env.SITE_BASELINE||baseline.revision,old=p=>execFileSync('git',['show',`${base}:${p}`],{encoding:'utf8'});
const data=JSON.parse(read('data.json')),prior=JSON.parse(old('data.json')),html=read('index.html');
const canonicalCases=['trust','taste','bundles','rag'];
const expected={all:['taste','trust','next-screen','bundles'],ai:['rag','trust','taste','bundles'],search:['menu','next-screen','rag','trust'],life:['taste','next-screen','trust','bundles'],growth:['bundles','first-flight','trust','taste']};
assert.deepEqual(selected.map(x=>x.id),canonicalCases);
assert.deepEqual(directions.map(d=>d.id),Object.keys(expected));
for(const d of directions){assert.deepEqual(d.order,expected[d.id]);assert.equal(new Set(d.order).size,4);}
assert.equal(html.includes(renderSelected(data)),true,'All default content/links must be in HTML');
const newStudios=[['scene-revision','/studio/script/','main'],['menu-search','/studio/menu/','main'],['generation-quote','/studio/credits/','main'],['decision-lab','/decision-lab/','main'],['first-flight','/first-flight/','main'],['next-screen','/next-screen/','main']];
const newIds=new Set(newStudios.map(([id])=>id));
const additions=data.projects.filter(p=>!prior.projects.some(oldProject=>oldProject.id===p.id));
assert.deepEqual(additions.map(p=>[p.id,p.url,p.group]),[['renovation','/renovation/','main'],...newStudios]);
assert.deepEqual(data.projects.filter(p=>p.id!=='renovation'&&!newIds.has(p.id)).map(p=>p.id),prior.projects.map(p=>p.id));
const ids=new Set(selected.map(s=>s.project));
assert.deepEqual(Object.keys(baseline.allowedProjectChanges),[...ids],'Only the four approved projects have content exceptions');
const protectedProject=(project,paths)=>{const copy=structuredClone(project);for(const path of paths){const keys=path.split('.');let owner=copy;for(const key of keys.slice(0,-1))owner=owner?.[key];if(owner)delete owner[keys.at(-1)];}return copy;};
// The public Eval entry pins the sample and the dimension explicitly.
const evalEntry='/llm-output-eval/?sample=e06&dimension=structure';
assert.equal(data.projects.find(p=>p.id==='eval').url,evalEntry);
assert.ok(html.includes('href="/llm-output-eval/workspace/"'));
const expectedEval={...prior.projects.find(p=>p.id==='eval'),url:evalEntry};
for(const id of ids){const allowed=baseline.allowedProjectChanges[id];assert.deepEqual(protectedProject(data.projects.find(p=>p.id===id),allowed),protectedProject(id==='eval'?expectedEval:prior.projects.find(p=>p.id===id),allowed),'Owned project changed outside explicit display-copy/image-size whitelist: '+id);}

for(const p of prior.projects)if(!ids.has(p.id))assert.deepEqual(data.projects.find(n=>n.id===p.id),p,'Unrelated project: '+p.id);
const revisedFacts=syncProfile(structuredClone(prior));
for(const k of Object.keys(prior).filter(k=>k!=='projects'))assert.deepEqual(data[k],revisedFacts[k],'Unrelated supplied facts: '+k);
for(const s of selected){const p=data.projects.find(p=>p.id===s.project),study=studies.find(study=>study.id===s.id);assert.ok(p.url&&p.github);assert.equal(study.project,p.id);assert.ok(html.includes(`data-selected-demo="${p.id}"`));assert.ok(read(`cases/${s.id}/index.html`).includes(study.summary.zh));}
assert.equal(data.projects.find(p=>p.id==='commute').url,'/commute-compare/');
for(const d of Object.keys(DIRECTIONS)){const {room}=createTastePreview(d);assert.ok(room.artwork);assert.equal(room.memories.length,0);assert.equal(room.canvas.artDirection,d);assert.ok(directionSvg(room,posterContent).includes('无用之美'));}
const c=bundleFixture.candidate;for(const adoption of [0,.05,.25,.5,1]){const r=simulateOne({...c,adoption});assert.ok(Math.abs(r.addedMargin-r.existingLoss-r.marginLift)<1e-10);}
const be=breakEvenAdoption(c);assert.ok(be.rate>0&&be.rate<1);assert.ok(html.includes((be.rate*100).toFixed(1)+'%'));
const corpus=JSON.parse(read('rag-lab/public-corpus.json'));assert.equal(corpus.documents.length,12);
for(const [date,snapshot,days] of [['2026-06-30','baseline','30天'],['2026-10-28','baseline','14天'],['2026-10-28','revised','10天']]){const run=retrieveRun(corpus.documents,{question:'显示器可以借多久？',date,snapshot,generation:'extractive'},'employee','original-example');assert.ok(run.facts.some(f=>f.value===days));assert.ok(run.citations.length);}
const manifest=JSON.parse(read('assets/demo-preview/provenance.json'));for(const source of manifest.sources)assert.equal(hash(read(source.target)),source.outputSha256);
const captures=JSON.parse(read('assets/work/showcase/captures.json')).records,oldCaptures=JSON.parse(old('assets/work/showcase/captures.json')).records;
for(const id of ids){const capture=captures.find(c=>c.id===id),p=data.projects.find(p=>p.id===id);assert.ok(capture?.capturedAt&&capture.state);assert.equal(hash(fs.readFileSync(capture.full)),capture.fullSha256);assert.equal(hash(fs.readFileSync(capture.crop)),capture.cropSha256);assert.deepEqual(p.presentation.coverSize,capture.publicDisplay?.size||capture.cropSize);if(capture.publicDisplay){assert.deepEqual(capture.publicDisplay,{...publicCovers[id],state:'Previously published verification screenshot of the refined workbench. Reused as-is; not a new capture or model call.'});assert.equal(p.presentation.image,publicCovers[id].full);assert.equal(p.presentation.thumbnail,publicCovers[id].thumbnail);}}
for(const c of oldCaptures)if(!ids.has(c.id))assert.deepEqual(captures.find(n=>n.id===c.id),c,'Unrelated capture changed: '+c.id);
assert.deepEqual(Object.keys(publicCovers),['eval','rag-lab'],'Only two explicitly approved public display sources');
assert.equal(evalPublicCoverUrl,'https://raw.githubusercontent.com/AndyZhang666666/llm-output-eval/9f66e9e730041033c4f90f2def6102952516c276/docs/screenshots/workbench-20261112/desktop.jpg');
assert.deepEqual(fixedPublicCoverDimensions(evalPublicCoverUrl),{width:1440,height:1000});
assert.equal(fixedPublicCoverDimensions('https://example.test/desktop.jpg'),null,'No arbitrary remote dimension overrides');
assert.equal(fixedPublicCoverDimensions(evalPublicCoverUrl+'?different=1'),null,'Exact public source pin only');
assert.equal(execFileSync('git',['hash-object',ragPublicCoverPath.slice(1)],{encoding:'utf8'}).trim(),publicCovers['rag-lab'].sourceBlob,'Public RAG PNG reuses the existing Git blob byte-for-byte');
assert.deepEqual(rasterSize(fs.readFileSync(ragPublicCoverPath.slice(1))),publicCovers['rag-lab'].size);
for(const [file,blob]of [['eval.jpg','94057130f59eec60cb17b731f82e9540faca2a0b'],['eval-crop.jpg','94057130f59eec60cb17b731f82e9540faca2a0b'],['rag-lab.jpg','1c536c0b00546c65a797337a580fc85f80597ce6'],['rag-lab-crop.jpg','1c536c0b00546c65a797337a580fc85f80597ce6']])assert.equal(execFileSync('git',['hash-object','assets/work/showcase/'+file],{encoding:'utf8'}).trim(),blob,'Retain original public archive: '+file);
assert.ok(read('cases/trust/index.html').includes('<img src="'+evalPublicCoverUrl+'" width="1440" height="1000"'));
assert.ok(read('cases/rag/index.html').includes('<img src="'+ragPublicCoverPath+'" width="1440" height="1000"'));

function region(source,id){const start=source.indexOf(`<section id="${id}"`),tags=/<\/?section\b[^>]*>/g;assert.ok(start>=0,id);tags.lastIndex=start;let depth=0,m;while((m=tags.exec(source))){depth+=m[0].startsWith('</')?-1:1;if(depth===0)return source.slice(start,tags.lastIndex);}assert.fail('Unclosed '+id);}
const outsideOwnedContent=source=>{let result=source.replace(region(source,'selected'),'<section id="selected">APPROVED_SELECTED_CONTENT</section>');result=result.replace(/<article id="project-renovation"[^]*?<\/article>\n?/,'');for(const id of ids)result=result.replace(new RegExp(`<article id="project-${id}"[^]*?</article>`),`<article id="project-${id}">APPROVED_PROJECT_CONTENT</article>`);result=result.replaceAll('app.js?v=20261115-renovation1','app.js?v=20261109-v2').replaceAll('projects-split.js?v=20261115-renovation1','projects-split.js?v=20261109-v2');return result.replace(/(assets\/demo-showcase\.(?:mjs|css)\?v=)[^"']*/g,'$1APPROVED_SELECTED_CACHE_KEY');};
// Keep the full prior release contract on the original site. Verify the accepted
// portfolio shell separately; the four demo sections remain product-owned above.
const at = (revision, file) => execFileSync('git', ['show', revision + ':' + file], {encoding:'utf8'});
const previous = file => at('3f75d663a5eac7eb7bc1aecd2d59e9a7d6bf365a', file);
const approved = file => at('855d58c0b390a7af51515fc3fd55ecf9dac8c22c', file);
const beforeCover = file => at('457a92c6f697896203ea06b33f59c142f1af1d2c', file);
const previousShell = previous('index.html');
assert.equal(outsideOwnedContent(previousShell),outsideOwnedContent(updateRoleLookup(old('index.html'))),'Entire V2 homepage shell and other cards outside the explicit four-project boundary');
for(const id of ['top','about','ai','work','experience','education','awards','uses','skills','jd','contact'])if(old('index.html').includes(`<section id="${id}"`))assert.equal(region(previousShell,id),region(updateRoleLookup(old('index.html')),id),'Protected section: '+id);
assert.equal(previous('app.js'),old('app.js').replace('data.json?v=20261107-squid2','data.json?v=20261115-renovation1'));
for(const resource of ['app.js','projects-split.js'])assert.ok(previousShell.includes(resource+'?v=20261115-renovation1'));
for(const file of ['style.css','bg-layers.js','motion.js','interactions.css','assets/showcase-motion.mjs','assets/hero-paper.css','assets/mobile-navigation.css','assets/mobile-navigation.mjs','assets/motion-governor.css','assets/motion-governor.mjs','scripts/case-reader.js'])assert.equal(previous(file),old(file),'Historical visual/interaction file: '+file);
// Only explicitly revised résumé surfaces are normalized. The rest of the
// original page, including portrait, selected interactions and all demos, stays pinned.
function withoutStudio(source){
 for(const [id] of newStudios)source=source.replace(new RegExp('<article id="project-'+id+'"[^]*?</article>\\n?'),'');
 return source.replace(/\n<!--studio-desk-->[^]*?<!--\/studio-desk-->/,'')
  .replace('<link rel="stylesheet" href="assets/studio-home.css">\n','')
  .replace('<script type="module" src="assets/studio-home.mjs"></script>\n','');
}
const publicShell = source => outsideOwnedContent(withoutStudio(source))
 .replace(/<meta (?:name="(?:description|twitter:description)"|property="og:description")[^>]*>\n/g,'')
 .replace(/<p class="hero-tagline[^>]*>[^]*?<\/p>/,'HERO_COPY')
 .replace(/<details class="resume-picker"[^]*?<\/details>/,'')
 .replace(/<p class="about-body"[^>]*>[^]*?<\/p>/g,'ABOUT_PARAGRAPH')
 .replace(/<dl class="work-notes">[^]*?<\/dl>(?:<aside class="side-evidence">[^]*?<\/aside>)?/,'WORK_COPY')
 .replace(/<div class="task-examples">[^]*?<\/div>/,'TASK_PROMPTS')
 .replaceAll('?v=cv1','?v=task1');
const releasedPage = beforeCover('index.html');
assert.equal(publicShell(releasedPage),publicShell(approved('index.html')),'Original site outside approved resume surfaces');
const releasedDesk = /<!--studio-desk-->[\s\S]*?<!--\/studio-desk-->/;
assert.ok(releasedDesk.test(releasedPage));
const expectedCover = renderHomeIntro(printCover(releasedPage.replace(releasedDesk, '<!--studio-desk-->' + renderWorkdesk() + '<!--/studio-desk-->')),data.about);
assert.equal(region(html,'top'),region(edition(expectedCover),'top'),'Complete cover with its three printed sheets');
assert.equal(publicShell(html),publicShell(edition(directoryHome(expectedCover,data.projects))),'Candidate preserves the cover and all sections outside the directory move');
const newApp=approved('app.js').replace('data.json?v=20261115-renovation1','data.json?v=cv1')
 .replace('${year(e.period)} · ${e.role}',"${[year(e.period),e.role].filter(Boolean).join(' · ')}")
 .replace('${year(e.period)} · ${e.roleEn || e.role}',"${[year(e.period),e.roleEn || e.role].filter(Boolean).join(' · ')}");
assert.equal(read('app.js'),newApp);
for(const file of ['style.css','bg-layers.js','motion.js','interactions.css','assets/showcase-motion.mjs','assets/mobile-navigation.css','assets/mobile-navigation.mjs','assets/motion-governor.css','assets/motion-governor.mjs'])assert.equal(read(file),old(file),'Preserved interaction: '+file);
// Explicit language links changed only the case reader. Its public controls are exercised in test-entry-links.cjs.
assert.equal(execFileSync('git',['hash-object','scripts/case-reader.js'],{encoding:'utf8'}).trim(),'7071f794f41ca2016a37fff753c3c4e1b550d711','Reviewed bilingual case reader');
assert.equal(beforeCover('assets/hero-paper.css'),approved('assets/hero-paper.css'),'Released responsive portrait placement');
for(const image of ['portrait-light.png','portrait-dark.png']){
  const filename = 'assets/gen/' + image;
  const published = execFileSync('git',['rev-parse','457a92c:' + filename],{encoding:'utf8'}).trim();
  assert.equal(execFileSync('git',['hash-object',filename],{encoding:'utf8'}).trim(),published,'Original portrait retained: ' + image);
}
const oldEducation=old('education.js');
const expectedEducation=oldEducation.slice(0,oldEducation.indexOf('  // Subject-specific geometry.')) +
  oldEducation.slice(oldEducation.indexOf('  // ---------- 1.')).replace('        thesisFigure(type) +','        window.AcademicArt.figure(type) +');
assert.equal(read('education.js'),expectedEducation,'Only thesis drawing ownership changed in education');
assert.equal(read('academic-art.js').split('  var paused = false;')[1],old('academic-art.js').split('  var paused = false;')[1],'Original motion and language controls');
assert.ok(read('education.css').startsWith(old('education.css')),'All preexisting education styles are preserved');
assert.equal(enhancePortfolioV2(html),html,'V2 enhancement and current selected resource revisions compose idempotently');
assert.deepEqual(Object.keys(presentationCases),canonicalCases,'Presentation follows the four current product-owned mechanisms');
for(const href of Object.values(presentationCases)){const url=new URL(href,'https://example.test');assert.ok(read(url.pathname.slice(1)+'index.html').includes(`id="${url.hash.slice(1)}"`),'Real case mechanism: '+href);const entered=new URL(withPresentationQuery(url.href));assert.equal(entered.searchParams.get('present'),'1');assert.equal(new URL(withoutPresentationQuery(entered.href)).href,url.href,'Presentation exit preserves route and anchor');}
for(const item of selected){
 const file=`cases/${item.id}/index.html`,current=read(file);
 assert.equal(current.replace(/<main>[^]*<\/main>/,'<main></main>'),approved(file).replace(/<main>[^]*<\/main>/,'<main></main>'),'Approved portfolio case shell/scripts: '+file);
 for(const [,image,width,height] of current.matchAll(/<img src="([^"]+)" width="(\d+)" height="(\d+)"/g)){if(/^https?:/.test(image))assert.equal(image,evalPublicCoverUrl,'Remote case image is exactly the pinned public Eval image');const size=image===evalPublicCoverUrl?fixedPublicCoverDimensions(image):rasterSize(fs.readFileSync(image.slice(1)));assert.deepEqual({width:Number(width),height:Number(height)},size,'Actual image dimensions: '+image);}
}
const snapshot=['index.html','data.json','works/index.html','assets/work-inventory.mjs',...selected.map(s=>`cases/${s.id}/index.html`)].map(p=>[p,hash(read(p))]);
execFileSync(process.execPath,['scripts/update-content.mjs','--selected-only'],{stdio:'pipe'});for(const [file,value] of snapshot)assert.equal(hash(read(file)),value,'Idempotent current-shell generation: '+file);
console.log('PASS: PRD directions, four canonical previews, original portfolio plus the renovation demo, studio projects, Decision Studio, Before You Boost and The Next Six, all supplied facts, protected visual sections and idempotent scoped generation.');

await import('./test-task-lookup.mjs');

await import('./test-work-directory.mjs');

await import('./test-decision-studio.mjs');
await import('./test-preview-routes.mjs');

// Exercise the same pure ranker used by the public sheet and the full tool.
execFileSync(process.execPath,['--test','next-screen/tests/rank.test.mjs','next-screen/tests/copy.test.mjs','next-screen/tests/policy.test.mjs','next-screen/tests/trial.test.mjs'],{stdio:'inherit'});
