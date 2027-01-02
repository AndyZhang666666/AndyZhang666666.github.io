import {objects,studioURL} from '../content/studio-objects.mjs';
import {hero, resumes, aboutStrategy, quickTasks, work, evidence} from '../content/resume-profile.mjs';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const bilingual=(zh,en,tag='span',cls='')=>`<${tag}${cls?' class="'+cls+'"':''} data-zh="${escape(zh)}" data-en="${escape(en)}">${escape(zh)}</${tag}>`;
const example=(key,by='evidence')=>{
 const o=objects.find(item=>item[by]===key);
 return o?'<a class="independent-example" href="'+studioURL(o)+'">'+bilingual('独立作品 · '+o.name[0],'Independent work · '+o.name[1])+' ↗</a>':'';
};
const notes=(owner)=>evidence.filter(x=>x.owner===owner).map(item=>
 `<details class="evidence-note" id="evidence-${item.id}"><summary>${bilingual(...item.title)}</summary>${bilingual(...item.desc,'p')}${example(item.id)}${['fde','content'].includes(owner)?`<a href="${owner==='fde'?'/cases/agent-workflow/':'#project-content'}">${bilingual('查看项目','View project')} ↗</a>`:''}</details>`).join('');
export function experienceHTML(){
 return `<dl class="work-notes">${work.map(([id,zh,en,skill,skillEn,date,dateEn])=>
  `<div id="work-${id}"><dt>${bilingual(zh,en)}${date?bilingual(date,dateEn,'small','work-period'):''}</dt><dd>${bilingual(skill,skillEn)}${notes(id)}</dd></div>`).join('')}</dl><aside class="side-evidence">${bilingual('独立实践','Independent work','h3')}${notes('fde')}${notes('content')}</aside>`;
}
export function resumeLinks(){
 return `<details class="resume-picker" id="resumes"><summary>${bilingual('查看简历','View résumés')}</summary><ul>${resumes.map(([id,zh,en,tip,tipEn])=>`<li><a href="/assets/cv/${id}.pdf" target="_blank" rel="noopener">${bilingual(zh,en)} <small>${bilingual('PDF ↗','PDF in Chinese ↗')}</small></a>${bilingual(tip,tipEn,'small')}${id==='strategy-product'?example(id,'cv'):''}</li>`).join('')}</ul></details>`;
}
export function renderHomeIntro(html, about) {
 const actions = '<div class="hero-cta reveal">' +
  '<a href="#jd" class="btn btn-primary">' + bilingual('按任务找作品','Find work by task') + ' <span aria-hidden="true">↗</span></a>' +
  '<a href="#selected" class="btn btn-ghost">' + bilingual('体验精选作品','Try selected work') + '</a>' +
  '<a href="https://github.com/AndyZhang666666" class="portfolio-git" target="_blank" rel="noopener">GitHub ↗</a></div>';
 const paragraphs = ['lead', 'body', 'body2', 'body3'].map(key =>
  bilingual(about[key], about[key + 'En'], 'p', key === 'lead' ? 'about-lead' : 'about-body')
 ).join('\n      ');
 return html.replace(/<section id="top"[^>]*>[\s\S]*?<\/section>/, cover => cover
  .replace(/<span class="hero-example"[^>]*>[^<]*<\/span>/, () => bilingual(...hero[1],'span','hero-example'))
  .replace(/<details class="resume-picker"[\s\S]*?<\/details>/, () => cover.includes('class="folio-cta"') ? resumeLinks() : '')
  .replace(/<div class="hero-cta reveal">[\s\S]*?<\/div>(?:\s*<a href="#jd" class="hero-jd-link[\s\S]*?<\/a>)?/, () => actions + resumeLinks())
 ).replace(/<section id="about"[^>]*>[\s\S]*?<\/section>/, section => section
  .replace('<div class="section-head reveal">', '<div class="section-head">')
  .replace(/<div class="about-main(?: reveal)?">[\s\S]*?<\/div>/,
   () => '<div class="about-main">\n      ' + paragraphs + '\n    </div>')
 ).replace(/(href="bg-layers\.css)\?v=[^"]+/, '$1?v=about-print1');
}
export const resultPrompts=()=>quickTasks.map(([id,zh,en])=>`<button type="button" class="jd-sample" data-task="${id}" aria-pressed="false">${bilingual(zh,en)}<span aria-hidden="true">↗</span></button>`).join('');
const replacements=[
 ['2026.02','2026.03'],['38 个 Skill','40+ 个可复用 Skill'],['38 Skills','40+ reusable Skills'],['6000 次','1 万+ 次'],['6,000 monthly tool calls','over 10,000 monthly tool calls']
];
export const correctFacts=value=>replacements.reduce((v,[before,after])=>v.replaceAll(before,after),value);
export function syncProfile(data){
 data.tagline=hero[0][0];data.taglineEn=hero[0][1];
 [data.about.body3,data.about.body3En]=aboutStrategy;
 data.education[0].period='2024.09 – 2026.03';
 data.evidenceCatalog=JSON.parse(correctFacts(JSON.stringify(data.evidenceCatalog)));
 data.experience=work.map(([id,company,companyEn,role,roleEn,period='',periodEn=''])=>{
   const items=evidence.filter(e=>e.owner===id);
   return {company,companyEn,role:items[0].title[0],roleEn:items[0].title[1],period,periodEn,highlights:items.map(e=>e.desc[0]),highlightsEn:items.map(e=>e.desc[1]),works:items.map(e=>({name:e.title[0],nameEn:e.title[1]}))};
 });
 return data;
}
