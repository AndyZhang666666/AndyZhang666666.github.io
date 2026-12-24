import {previewURL} from '../assets/preview-entry.mjs';
import {renderDecisionStudio} from './decision-studio.mjs';
import {directions,studies} from './editorial.mjs';
import {escapeHtml as e} from '../assets/project-cards.mjs';
import {exhibitSheet} from './exhibit-art.mjs';
import {previewRenderers} from './preview-markup.mjs';
export {sharedFixture,bundleFixture} from './preview-markup.mjs';

const L=(zh,en)=>({zh,en});
const t=(tag,cls,pair)=>`<${tag}${cls?` class="${cls}"`:''} data-zh="${e(pair.zh)}" data-en="${e(pair.en)}">${e(pair.zh)}</${tag}>`;
const arrow='<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M8 3l5 5-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Keep the canonical case studies separate from stand-alone interactive exhibits.
export const selected=[
 {id:'trust',project:'eval',label:L('Eval Lab','Eval Lab'),short:L('定位原文，复核一条评语','Review a 2/5 judgement'),question:L('只交开场，也该因为没写结尾扣分吗？','Should an opening lose points for a missing ending?'),judgement:L('模型给结构打了 2 分。对照最后一句，你会采纳这条评语吗？','Read the cited line and decide whether it supports the low score.'),status:L('此处为历史记录回放 · 未重新调用模型','Historical replay in this preview · No new model call')},
 {id:'taste',project:'taste',label:L('偏爱实验室','TasteRoom'),short:L('给同一段文字换一种构图','Try a second layout'),question:L('你喜欢这张海报，还是这套字体？','Is it the poster or the type you like?'),judgement:L('先挑一版构图。进工作室换份文案，只动字体、留白或配色，看你还会不会选它。','Pick a layout. In the studio, try it on a new brief and vary only the type, spacing or colour.'),status:L('原创 SVG 构图 · 本页切换不保存偏好','Original SVG compositions · No preference is saved here')},
 {id:'bundles',project:'bundle',label:L('Bundle Lab','Bundle Lab'),short:L('调采纳率，算出套餐盈亏','Change adoption and check the margin'),question:L('每单多花一分钱，套餐还赚吗？','Will one extra cent per order wipe out the gain?'),judgement:L('可乐和鸡腿饭打 88 折。调一调有多少人会多买一件，再算上处理费。','Offer 12% off chicken rice with cola. Vary how many shoppers add an item, then check the handling cost.'),status:L('合成订单中的候选 · 条件推演，非真实收益','Candidate from synthetic orders · Scenario, not observed profit')},
 {id:'rag',project:'rag-lab',label:L('可信 RAG','Trustworthy RAG'),short:L('换个日期，重查一条依据','Change a date and check the evidence'),question:L('资料是真的，为什么引用它仍会答错？','Why can a real source support the wrong answer?'),judgement:L('先核对日期、版本与适用条件，再组织答复。完整工具可处理自己的资料；未知条款保留给人确认。','Check dates, versions and applicability before drafting an answer. Bring your own sources to the full tool; unknown clauses remain for human confirmation.'),status:L('公开原创资料 · 真实本机检索与规则摘录，无模型调用','Original public examples · Actual local retrieval and rule extraction, no model call')},
];
const menu={id:'menu',method:'/works/#project-menu-search',project:'menu-search',label:L('双语菜单','Menu search'),short:L('只改排序，看谁排第一','Change ranking, not recall'),question:L('搜鸡肉卷，怎么排第一的是鹰嘴豆饼？','Why is falafel first for a chicken wrap?'),judgement:L('同样放宽到所有卷类，只改变排序。看找回的条数和第一道菜是否同时改善。','Keep the same expanded set of wraps and change only ranking. Check both retrieval and the first dish.'),status:L('18 条自编双语查询 · 完整工具另有 8 条复验','18 original test queries · 8 more in the full tool')};
const flight={
 id:'first-flight',project:'first-flight',method:'/first-flight/#method',
 label:L('首投之前','Before You Boost'),short:L('检查这张广告','Check this ad'),
 question:L('这张广告，老客点进来能打八折吗？','Who actually gets 20% off?'),
 judgement:L('改掉错误承诺，找回被裁掉的条件。看过对照组，再决定要不要加预算。','Fix the promise and uncover the hidden offer terms. Check the control group before increasing the budget.'),
 status:L('虚构商店 · 模拟不投放、不扣费','Simulated shop · No ad delivery or charges.')
};
const nextScreen={
 id:'next-screen',project:'next-screen',method:'/next-screen/#method',
 label:L('下一屏','The Next Six'),short:L('改一次推荐','Adjust this feed'),
 question:L('看完一次，就要一直推吗？','Finished watching. Want six more?'),
 judgement:L('同一条露营短片，三种「不想看」。哪一种会连摄影作品也一起藏掉？','Three ways to say “not interested” after the same camping clip. Which one also hides a photo?'),
 status:L('刚看完一条露营短片 · 示例内容 · 本地排序','You just finished a camping clip · Fictional feed ranked locally')
};
export const exhibits=[...selected,menu,flight,nextScreen];
const handoffs={
 'next-screen':L('切到明天，看什么会恢复。也可以直接','See what returns tomorrow, or '),
 'first-flight':L('只带入这次改稿。投给谁、是否模拟，仍由你决定。','Only the draft carries over. You choose the audience and decide whether to simulate.'),
 trust:L('你可以把试判带去核对，确认后才会写入复核记录。','Open this score and your tentative verdict. Save it only after review.'),
 taste:L('只接续构图方向，偏好另行确认。','Only the layout transfers. Preferences require confirmation.'),
 bundles:L('带入相同套餐、折扣与采纳率。处理费单列试算，原草稿保留。','Carry the bundle, discount and adoption. Handling costs are a separate stress test. Saved drafts stay intact.'),
 rag:L('按所选日期与资料版本重新检索，不复制旧答案。','Run the selected date and snapshot again, without copying an old answer.'),
 menu:L('带入这次的排序选择。切换复验组，看看换个问法会怎样。','Continue with this ranking. Try the extra batch to test new wording.'),
};
export const bundleArgs={listPrice:20,bundleP:18,partialSpend:12,hitRate:.2,costRatio:.4,existingRedemption:1};
export function renderSelected(data,{directory=false}={}){
 const order=directions[0].order,first=order[0];
 const ordered=[...order.map(id=>exhibits.find(s=>s.id===id)),...exhibits.filter(s=>!order.includes(s.id))];
 const tabs=ordered.map(s=>{
  const p=data.projects.find(p=>p.id===s.project),active=s.id===first,visible=order.includes(s.id);
  return `<a id="selected-tab-${s.id}" class="showcase-choice" role="tab" href="${e(previewURL(s.id))}" target="_blank" rel="noopener" aria-controls="selected-panel-${s.id}" aria-selected="${active}" data-selected-id="${s.id}"${visible?'':' hidden'}>${t('strong','',s.label)}${t('span','',s.short)}<span class="showcase-choice-arrow" aria-hidden="true">${arrow}</span></a>`;
 }).join('');
 const panels=ordered.map(s=>{
  const p=data.projects.find(p=>p.id===s.project),study=studies.find(study=>study.id===s.id);
  const method=study?'/cases/'+study.id+'/':s.method;
  if(!method)throw Error('Missing method for '+s.id);
  const fresh=s.id==='next-screen'?`<a class="showcase-process" href="${e(previewURL(s.id))}" target="_blank" rel="noopener" data-next-original hidden>${t('span','',L('从原屏开始','Start with the original feed'))}</a>`:'';
  const note = s.id==='next-screen'
   ? `<p class="showcase-handoff">${t('span','',handoffs[s.id])}<a href="/next-screen/#policy" data-next-policy target="_blank" rel="noopener">${t('span','',L('试调推荐规则','tune the rules'))} ↗</a></p>`
   : t('p','showcase-handoff',handoffs[s.id]);
  return exhibitSheet(s, `<article id="selected-panel-${s.id}" class="showcase-panel" role="tabpanel" aria-labelledby="selected-tab-${s.id}" data-preview="${s.id}"><header class="showcase-panel-head"><div>${t('h3','',s.question)}${t('p','showcase-judgement',s.judgement)}</div><a class="entry-at-question" data-continue href="${e(previewURL(s.id))}" target="_blank" rel="noopener">${t('span','',L('直接打开','Open tool'))}${arrow}</a></header>${t('p','showcase-disclosure',s.status)}${previewRenderers[s.id]()}<div class="showcase-panel-footer"><div class="showcase-links"><a class="showcase-process showcase-open" href="${e(previewURL(s.id))}" target="_blank" rel="noopener" data-selected-demo="${s.project}">${t('span','',L('打开完整工具','Open full tool'))}${arrow}</a>${s.id==='trust'?'<a class="showcase-process" href="/llm-output-eval/workspace/" target="_blank" rel="noopener"><span data-zh="用自己的文稿" data-en="Use your own draft">用自己的文稿</span></a>':''}${fresh}<a class="showcase-process" href="${e(method)}" target="_blank" rel="noopener">${t('span','',s.id==='menu'?L('规则与依据','Rules & evidence'):L('设计过程','Design process'))}</a>${p.github?`<a class="showcase-source" href="${e(p.github)}" target="_blank" rel="noopener">${t('span','',L('源码','Source'))}</a>`:''}</div>${note}</div></article>`, !order.includes(s.id));
 }).join('');
 const destination=directory?'#catalog':'/works/#catalog';
 const cues={
  'next-screen':L('一次完播算兴趣吗？','Does one view count?'),
  taste:L('构图还是字体？','Layout or type?'),
  trust:L('开场该扣分吗？','Is 2/5 fair?'),
  'first-flight':L('老客也能打八折吗？','20% off for whom?'),
  menu:L('找到了，排对了吗？','Right dish first?'),
  bundles:L('多一分钱还赚吗？','One cent too much?'),
  rag:L('哪版条款适用？','Which rule applies?'),
 };
 const jumps=ordered.map(s=>`<div data-route-card="${s.id}"${order.includes(s.id)?'':' hidden'}><a href="#print-${s.id}" data-jump="${s.id}">${t('span','',s.label)}${t('small','',cues[s.id])}</a><a href="${e(previewURL(s.id))}" target="_blank" rel="noopener" data-fast="${s.id}">${t('span','',L('打开','Open'))}${arrow}<span class="showcase-sr">${t('span','',s.label)}</span></a></div>`).join('');
 const routes=[['ai','AI 产品','AI product'],['strategy','搜索策略','Search'],['growth','增长变现','Growth']];
 const guided=`<nav class="quick-tours" aria-label="按岗位看 / Guided tours">${t('strong','',L('按岗位看 90 秒','90-second tours'))}${routes.map(([id,zh,en])=>`<a href="/?present=1&amp;tour=${id}#selected" data-tour="${id}">${t('span','',L(zh,en))}</a>`).join('')}</nav>`;
 const heading=directory?L('作品集','Portfolio'):L('先动手，再看设计。','Try a decision. See the design.');
 return `<section id="selected" class="section showcase print-exhibits" aria-labelledby="selectedTitle"><div class="print-mast"><${directory?'h1':'h2'} id="selectedTitle" data-zh="${e(heading.zh)}" data-en="${e(heading.en)}">${e(heading.zh)}</${directory?'h1':'h2'}><a class="print-catalog-link" href="${destination}">${t('span','',L(`全部 ${data.projects.length} 项作品`,`All ${data.projects.length} works`))}${arrow}</a></div>
 <div class="print-nav">${guided}<label class="showcase-direction" for="showcaseDirection">${t('span','showcase-sr',L('优先方向','Start with'))}<select id="showcaseDirection">${directions.map(d=>`<option value="${d.id}" data-order="${d.order.join(',')}" data-zh="${e(d.label.zh)}" data-en="${e(d.label.en)}">${e(d.label.zh)}</option>`).join('')}</select></label></div>
 <nav class="print-jumps" aria-label="选标题试玩，选箭头打开完整工具 / Preview or open a full tool">${jumps}</nav>
 <div class="showcase-shell"><div class="showcase-choices" role="tablist" aria-label="精选作品 / Featured work" aria-orientation="vertical">${tabs}</div><div class="showcase-stage"><div class="print-stack">${panels}</div></div></div>
 ${renderDecisionStudio()}
 <p id="showcaseStatus" class="showcase-sr" role="status" aria-live="polite"></p><noscript><p>可展开海报阅读样例，进入完整工具继续操作。 / Open a poster to read the sample and visit the full tool.</p></noscript></section>`;
}
