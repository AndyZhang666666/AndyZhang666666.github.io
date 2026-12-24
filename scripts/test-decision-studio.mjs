import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {lookup} from '../assets/task-search.mjs';
import {renderDecisionStudio} from '../content/decision-studio.mjs';
import {orderedProjects, topicFor} from '../content/work-directory.mjs';

const read = name => readFileSync(name, 'utf8');
const {projects} = JSON.parse(read('data.json'));
const prior = JSON.parse(execFileSync('git',['show','b3a9dc944eb68b1729cf84e3f532da07e9a1decd:data.json'],{encoding:'utf8'}));
for (const item of prior.projects) assert.ok(projects.some(p => p.id === item.id), item.id);
assert.ok(projects.length >= prior.projects.length + 1);
const project = orderedProjects(projects)[0];
assert.equal(project.id, 'decision-lab');
assert.equal(topicFor(project), 'life');
assert.equal(project.url, '/decision-lab/');
assert.equal(project.iterationUrl, '/decision-lab/method.html');
assert.equal(project.personalUrl, '/decision-lab/?mode=personal');
assert.match(project.github, /\/tree\/main\/_decision-studio$/);
for (const term of ['职业决策','决策演练室','Decision Studio']) {
  assert.equal(lookup(term).items[0]?.task.id, project.id, term);
}
const cover = renderDecisionStudio();
for (const file of ['index.html','works/index.html']) {
  const html = read(file);
  assert.ok(html.includes('/assets/decision-studio.css'));
  assert.ok(html.includes(cover));
  assert.equal(html.split('id="decision-studio"').length,2);
  assert.ok(html.indexOf(cover) > html.indexOf('class="print-stack"'));
  assert.ok(html.includes('value="life" data-order="taste,next-screen,trust,bundles"'));
  assert.ok(html.includes('全部 '+projects.length+' 项作品'));
}
assert.match(read('works/index.html'), /id="work-list">\s*<article id="project-decision-lab"/);
for (const option of ['A','B']) assert.ok(cover.includes('/decision-lab/?case=offer&amp;pick='+option));
for (const link of [project.personalUrl,project.iterationUrl]) assert.ok(cover.includes(link));
assert.match(cover,/虚构案例/);
assert.match(read('decision-lab/config.js'), /DECISION_LAB_API = ""/);
assert.match(read('decision-lab/method.html'),/未调用真实模型/);
assert.match(read('_config.yml'), /  - _decision-studio\n/);
const app = read('decision-lab/index.html');
const assets = Array.from(app.matchAll(/(?:href|src)="(\/decision-lab\/[^"]+)"/g), m=>m[1].slice(14));
assert.ok(assets.some(s=>s.endsWith('.css')) && assets.some(s=>s.startsWith('assets/index-') && s.endsWith('.js')));
for (const file of [...assets,'studio.mp4','workday.jpg','studio-sans.woff2','reader/chi_sim.traineddata.gz','reader/eng.traineddata.gz','reader/worker.min.js','THIRD_PARTY.txt']) {
  assert.ok(existsSync('decision-lab/'+file),file);
}
console.log('Decision Studio verified in both featured sections, the catalog and bilingual search. Public assets and static disclosures present.');
