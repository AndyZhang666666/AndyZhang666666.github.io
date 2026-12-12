import {renderDecisionStudio} from './decision-studio.mjs';
import {directions,studies} from './editorial.mjs';
import {escapeHtml as e} from '../assets/project-cards.mjs';
import {exhibitSheet} from './exhibit-art.mjs';
import {previewRenderers} from './preview-markup.mjs';
export {sharedFixture,bundleFixture} from './preview-markup.mjs';

const L=(zh,en)=>({zh,en});
const t=(tag,cls,pair)=>`<${tag}${cls?` class="${cls}"`:''} data-zh="${e(pair.zh)}" data-en="${e(pair.en)}">${e(pair.zh)}</${tag}>`;
const arrow='<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M8 3l5 5-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Four task-oriented products. Direction controls change order, never availability.
export const selected=[
 {id:'trust',project:'eval',label:L('Eval Lab','Eval Lab'),short:L('定位原文，复核一条评语','Review a 2/5 judgement'),question:L('这段开场，结构只值 2/5 吗？','Does this opening deserve 2/5 for structure?'),judgement:L('读一句原文，判断它能否支撑这条低分评语。','Read the cited line and decide whether it supports the low score.'),status:L('此处为历史记录回放 · 未重新调用模型','Historical replay in this preview · No new model call')},
 {id:'taste',project:'taste',label:L('偏爱实验室','TasteRoom'),short:L('给同一段文字换一种构图','Six compositions, your own poster'),question:L('同一份内容，哪种构图更像你？','Same words. Which composition feels right?'),judgement:L('同一份内容，试六套原创构图。完整工具加入自己的图文与活动信息，三种尺寸导出；保存偏好另行确认。','Try six original compositions with the same copy. Bring an image and event details to export in three sizes; memory needs separate consent.'),status:L('原创 SVG 构图 · 本页切换不保存偏好','Original SVG compositions · No preference is saved here')},
 {id:'bundles',project:'bundle',label:L('Bundle Lab','Bundle Lab'),short:L('调采纳率，算出套餐盈亏','Change adoption and check the margin'),question:L('套餐卖得更多，为什么还会少赚？','Why can more bundle sales mean less margin?'),judgement:L('新增贡献、既有让利和平衡点一起看。完整工具可导入订单、比较三方案，制定验证计划并回填观察。','Inspect gains, discount leakage and break-even together. Import orders, compare three scenarios, plan validation and record observations in the full tool.'),status:L('合成订单中的候选 · 条件推演，非真实收益','Candidate from synthetic orders · Scenario, not observed profit')},
 {id:'rag',project:'rag-lab',label:L('可信 RAG','Trustworthy RAG'),short:L('换个日期，重查一条依据','Change a date and check the evidence'),question:L('资料是真的，为什么引用它仍会答错？','Why can a real source support the wrong answer?'),judgement:L('先核对日期、版本与适用条件，再组织答复。完整工具可处理自己的资料；未知条款保留给人确认。','Check dates, versions and applicability before drafting an answer. Bring your own sources to the full tool; unknown clauses remain for human confirmation.'),status:L('公开原创资料 · 真实本机检索与规则摘录，无模型调用','Original public examples · Actual local retrieval and rule extraction, no model call')},
];
export const bundleArgs={listPrice:20,bundleP:18,partialSpend:12,hitRate:.2,costRatio:.4,existingRedemption:1};
export function renderSelected(data,{directory=false}={}){
 const order=directions[0].order,first=order[0];
 const ordered=[...order.map(id=>selected.find(s=>s.id===id)),...selected.filter(s=>!order.includes(s.id))];
 const tabs=ordered.map(s=>{
  const p=data.projects.find(p=>p.id===s.project),active=s.id===first,visible=order.includes(s.id);
  return `<a id="selected-tab-${s.id}" class="showcase-choice" role="tab" href="${e(p.url)}" target="_blank" rel="noopener" aria-controls="selected-panel-${s.id}" aria-selected="${active}" data-selected-id="${s.id}"${visible?'':' hidden'}>${t('strong','',s.label)}${t('span','',s.short)}<span class="showcase-choice-arrow" aria-hidden="true">${arrow}</span></a>`;
 }).join('');
 const panels=ordered.map(s=>{
  const p=data.projects.find(p=>p.id===s.project),study=studies.find(study=>study.id===s.id);
  return exhibitSheet(s, `<article id="selected-panel-${s.id}" class="showcase-panel" role="tabpanel" aria-labelledby="selected-tab-${s.id}" data-preview="${s.id}"><header class="showcase-panel-head"><div>${t('h3','',s.question)}${t('p','showcase-judgement',s.judgement)}</div></header>${t('p','showcase-disclosure',s.status)}${previewRenderers[s.id]()}<div class="showcase-panel-footer"><div class="showcase-links"><a class="showcase-process showcase-open" href="${e(p.url)}" target="_blank" rel="noopener" data-selected-demo="${s.project}">${t('span','',L('打开完整工具','Open full tool'))}${arrow}</a>${s.id==='trust'?'<a class="showcase-process" href="/llm-output-eval/workspace/" target="_blank" rel="noopener"><span data-zh="用自己的文稿" data-en="Use your own draft">用自己的文稿</span></a>':''}<a class="showcase-process" href="/cases/${study.id}/" target="_blank" rel="noopener">${t('span','',L('设计过程','Design process'))}</a>${p.github?`<a class="showcase-source" href="${e(p.github)}" target="_blank" rel="noopener">${t('span','',L('源码','Source'))}</a>`:''}</div>${t('p','showcase-handoff',s.id==='taste'?L('完整工具仅接续构图方向，不带入本页试用的授权。','The full tool receives only the direction, not preview consent.'):L('首页是独立预演；完整工具不带入本页临时判断或条件。','This is an isolated preview. Temporary reviews and conditions do not carry into the full tool.'))}</div></article>`);
 }).join('');
 const destination=directory?'#catalog':'/works/#catalog';
 const jumps=ordered.map(s=>`<a href="#print-${e(s.id)}" data-jump="${e(s.id)}">${t('span','',s.label)}</a>`).join('');
 const heading=directory?L('作品集','Portfolio'):L('先动手，再看设计。','Try a decision. See the design.');
 return `<section id="selected" class="section showcase print-exhibits" aria-labelledby="selectedTitle"><div class="print-mast"><${directory?'h1':'h2'} id="selectedTitle" data-zh="${e(heading.zh)}" data-en="${e(heading.en)}">${e(heading.zh)}</${directory?'h1':'h2'}><a class="print-catalog-link" href="${destination}">${t('span','',L(`全部 ${data.projects.length} 项作品`,`All ${data.projects.length} works`))}${arrow}</a></div>
 ${renderDecisionStudio()}
 <div class="print-nav"><nav class="print-jumps" aria-label="跳到精选 / Jump to work">${jumps}</nav><details class="showcase-direction"><summary>${t('span','',L('调整顺序','Change order'))}</summary><label for="showcaseDirection">${t('span','',L('优先方向','Start with'))}</label><select id="showcaseDirection">${directions.map(d=>`<option value="${d.id}" data-order="${d.order.join(',')}" data-zh="${e(d.label.zh)}" data-en="${e(d.label.en)}">${e(d.label.zh)}</option>`).join('')}</select></details></div>
 <div class="showcase-shell"><div class="showcase-choices" role="tablist" aria-label="精选作品 / Featured work" aria-orientation="vertical">${tabs}</div><div class="showcase-stage"><div class="print-stack">${panels}</div></div></div>
 <p id="showcaseStatus" class="showcase-sr" role="status" aria-live="polite"></p><noscript><p>可展开海报阅读样例，进入完整工具继续操作。 / Open a poster to read the sample and visit the full tool.</p></noscript></section>`;
}
