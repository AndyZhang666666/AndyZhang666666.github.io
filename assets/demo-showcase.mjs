import {perHundred,relay,syncFlightLinks} from './preview-entry.mjs?v=20261227-decisions';
import {citationLine,changePoster,mountPaperStack} from './exhibit-marks.mjs?v=1224';
import {renderProjectCards} from './project-cards.mjs';
import {createShowcaseMotion} from './showcase-motion.mjs?v=20261109-v2';
import {renderProductPrinciples,initProductPrinciples} from './product-principles.mjs?v=20261109-v2';
import {renderAiViews} from './ai-views.mjs';
import {initExecution,initRag} from './new-work-previews.mjs?v=1220';
import {isMotionReduced} from './motion-governor.mjs?v=20261109-v2';

// The page owns only ephemeral previews. Full tools keep their own state and storage.
const root=document.getElementById('selected');
const printIds=new Set([...document.querySelectorAll('#selected [data-sheet]')].map(sheet=>sheet.id));
const hashId=()=>printIds.has(location.hash.slice(1))?location.hash.slice(7):'';
const en=()=>document.documentElement.lang.startsWith('en');
const reduced=()=>isMotionReduced()||document.hidden;
const words=(node,zh,english)=>{if(!node)return;node.dataset.zh=zh;node.dataset.en=english;node.textContent=en()?english:zh;};
const translate=node=>node.querySelectorAll('[data-zh]').forEach(el=>{el.textContent=el.dataset[en()?'en':'zh'];});
const feedback=node=>{if(node?.animate&&!reduced())node.animate([{opacity:.6,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.16,1,.3,1)'});};
const press=(buttons,picked)=>buttons.forEach(button=>button.setAttribute('aria-pressed',String(button===picked)));
const fixture=id=>JSON.parse(document.getElementById(id).textContent);

function syncNextLinks(){
 const {palette}=document.documentElement.dataset;
 for(const link of root.querySelectorAll('a[href^="/next-screen/"]')){
  const url=new URL(link.href);
  url.searchParams.set('lang',en()?'en':'zh');
  if(['frost','copper','mist','indigo'].includes(palette))url.searchParams.set('palette',palette);
  link.setAttribute('href',url.pathname+url.search+url.hash);
 }
}

// Async profile rendering changes the height above deep-linked work. Correct it once,
// after data/fonts settle, but never take the scroll back after a visitor starts interacting.
if(['#selected','#projects','#ai'].includes(location.hash)||hashId()){
 let touched=false;
 const stop=()=>{touched=true;};
 for(const event of ['pointerdown','wheel','keydown','touchstart'])window.addEventListener(event,stop,{once:true,passive:true});
 document.addEventListener('portfolio:ready',()=>{
  document.fonts.ready.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!touched)document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'start',behavior:'instant'});
   for(const event of ['pointerdown','wheel','keydown','touchstart'])window.removeEventListener(event,stop);
  })));
 },{once:true});
}

window.refreshProductPrinciples=principles=>{
 const grid=document.getElementById('principleGrid');if(!grid)return;
 if(grid.querySelectorAll('[data-principle]').length!==principles.length){grid.innerHTML=renderProductPrinciples(principles);delete grid.dataset.practiceReady;initProductPrinciples(grid);translate(grid);}
};
initProductPrinciples(document.getElementById('principleGrid'));
window.refreshAiViews=items=>{
 const grid=document.getElementById('aiViewsGrid');if(!grid)return;
 if(grid.querySelectorAll('.ai-view-practice').length===items.length)return;
 grid.innerHTML=renderAiViews(items);translate(grid);
};

window.refreshProjectLibrary=projects=>{
 const grid=document.getElementById('projectGrid');if(!grid)return;
 const cards=[...grid.querySelectorAll('[data-project-id]')];
 // The build already emits the exact same cards; keep their native motion/group handlers.
 if(cards.length===projects.length&&projects.every(p=>cards.some(card=>card.dataset.projectId===p.id)))return;
 grid.innerHTML=renderProjectCards(projects);translate(grid);
};

function initEval(panel){
 const button=panel.querySelector('[data-eval-locate]'),quotes=[...panel.querySelectorAll('[data-eval-source-quote],[data-eval-full-quote]')];
 const reviews=[...panel.querySelectorAll('[data-eval-review]')],clear=panel.querySelector('[data-eval-clear]');
 const labels={supported:['支持该判断','Supported'],unsupported:['评语存疑','Questionable'],needs_context:['需要更多上下文','Needs more context']};
 const cited=panel.querySelector('[data-eval-citation]'),join=citationLine(panel),open=panel.querySelector('[data-eval-open]');
 button.disabled=cited.disabled=false;
 cited.addEventListener('click',()=>button.click());
 button.addEventListener('click',()=>{
  const active=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(active));
  cited.setAttribute('aria-pressed',String(active));join(active);
  quotes.forEach(quote=>{if(active){const mark=document.createElement('mark');mark.textContent=quote.textContent;quote.replaceChildren(mark);}else quote.replaceChildren(document.createTextNode(quote.textContent));});
  words(button.querySelector('span'),active?'取消高亮':'定位原文',active?'Clear highlight':'Locate quote');
  words(panel.querySelector('[data-eval-status]'),active?'已定位到原文。引用存在，是否支持评语仍待人工判断。':'点击定位，检查这条评语所引用的原文。',active?'Quotation located. Whether it supports the comment still requires human judgement.':'Locate the quotation to inspect the source behind the comment.');
  const source=panel.querySelector('.preview-source');
  if(active && matchMedia('(max-width: 820px)').matches) {
   source.focus({preventScroll:true});
   source.scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'});
  }
  if(active && !matchMedia('(max-width: 820px)').matches) {
   const desk=panel.querySelector('.preview-eval');
   if(panel.querySelector('.preview-human-review').getBoundingClientRect().bottom>innerHeight)
    desk.scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'});
  }
  feedback(quotes[0]);
 });
 reviews.forEach(review=>{review.disabled=false;review.addEventListener('click',()=>{
  const resolved=review.dataset.evalReview==='supported';words(open,resolved?'0 项待定':'1 项待定',resolved?'0 open':'1 open');
  const [zh,english]=labels[review.dataset.evalReview];press(reviews,review);clear.disabled=false;relay(panel,review.dataset.evalReview);
  words(panel.querySelector('[data-eval-verdict]'),zh,english);
  words(panel.querySelector('[data-eval-status]'),`本页试用：${zh}。原始评分仍为 2 / 5；未写入完整工具。`,`Preview review: ${english}. The original score remains 2 / 5; nothing is saved to the full tool.`);
  feedback(panel.querySelector('.preview-review-record'));
 });});
 clear.addEventListener('click',()=>{press(reviews,null);clear.disabled=true;relay(panel,null);words(open,'1 项待定','1 open');words(panel.querySelector('[data-eval-verdict]'),'尚未复核','Unreviewed');words(panel.querySelector('[data-eval-status]'),'试用判断已清除；历史评分与原文不变。','Preview review cleared. The saved score and source are unchanged.');});
}
async function initTaste(panel){
 const [{directionSvg,DIRECTIONS},{createTastePreview,posterContent}]=await Promise.all([import('../tasteroom/directions.js?v=20261112-craft1'),import('./demo-preview/taste-session.mjs?v=20261112-craft1')]);
 const buttons=[...panel.querySelectorAll('[data-taste-direction]')];
 buttons.forEach(button=>{button.disabled=false;button.addEventListener('click',()=>{
  const direction=button.dataset.tasteDirection,{room}=createTastePreview(direction);
  changePoster(panel.querySelector('[data-taste-canvas]'),directionSvg(room,posterContent));
  relay(panel,direction);
  press(buttons,button);const english={swiss:'Swiss modernism',deconstructed:'Deconstructivism',editorial:'Editorial',bauhaus:'Bauhaus geometry',japanese:'Japanese whitespace',risograph:'Two-ink print'};words(panel.querySelector('[data-taste-status]'),`正在试「${DIRECTIONS[direction].name}」；同一文案，只传递方向到完整工具，不保存偏好。`,`Trying ${english[direction]}. The copy stays the same. Only direction transfers to the full tool; no preference is saved.`);
  panel.dataset.artDirection=direction;
 });});
}
function initCommute(panel){
 const data=fixture('commutePreviewInput'),buttons=[...panel.querySelectorAll('[data-commute-focus]')];
 const labels={cheapest:['费用','cost'],fastest:['月中位时间','monthly median time'],steadiest:['P10–P90 波动','P10–P90 variation']};
 buttons.forEach(button=>{button.disabled=false;button.addEventListener('click',()=>{
  const ids=data.focus[button.dataset.commuteFocus],names=data.routes.filter(r=>ids.includes(r.id)).map(r=>r.name).join(' / '),label=labels[button.dataset.commuteFocus];
  panel.querySelectorAll('[data-commute-route]').forEach(node=>node.dataset.focused=String(ids.includes(node.dataset.commuteRoute)));
  press(buttons,button);words(panel.querySelector('[data-commute-status]'),label[0]+'最低：'+names+'。只是当前模型内比较；未保存个人选择。','Lowest '+label[1]+': '+names+'. A model comparison, not a saved personal choice.');
  feedback(panel.querySelector('.preview-commute-routes'));
 });});
}
async function initShared(panel){
 const {previewConditions}=await import('../suibianju/product.mjs?v=20261024-v2');
 const session=fixture('sharedPreviewInput'),member=session.members.find(m=>m.id==='c');
 const buttons=[...panel.querySelectorAll('[data-shared-budget]')];
 buttons.forEach(button=>{button.disabled=false;button.addEventListener('click',()=>{
  const budget=Number(button.dataset.sharedBudget),result=previewConditions(session,'c',{...member.conditions,budget});
  panel.querySelector('[data-shared-count]').textContent=result.after.length;
  panel.querySelector('[data-shared-draft]').textContent='¥'+budget;
  panel.querySelectorAll('[data-candidate]').forEach(node=>{
   const feasible=result.after.some(r=>r.id===node.dataset.candidate);node.dataset.feasible=String(feasible);
   words(node.querySelector('[data-candidate-status]'),feasible?'满足已知硬条件':'超出预演预算',feasible?'Known hard constraints met':'Over the preview budget');
  });
  words(panel.querySelector('[data-shared-status]'),`¥${budget} 预演：${result.after.length} 个共同可行选项。确认预算仍为 ¥40；尚未全员确认。`,`¥${budget} preview: ${result.after.length} shared feasible options. Confirmed budget is still ¥40; no group agreement has been recorded.`);
  press(buttons,button);feedback(panel.querySelector('.preview-shared-result'));
 });});
}
async function initBundle(panel){
 const [{simulateOne},{centCheck}]=await Promise.all([import('./demo-preview/bundle-model.mjs'),import('./demo-preview/cent-check.mjs')]);
 const args=fixture('bundlePreviewInput'),buttons=[...panel.querySelectorAll('[data-bundle-adoption]')];
 const slider=panel.querySelector('[data-bundle-slider]');
 function adoption(rate,animate){
  const result=simulateOne({...args,adoption:rate}),positive=result.marginLift>=0;
  const flat=Math.abs(result.marginLift)<1e-9;
  words(panel.querySelector('[data-bundle-verdict]'),flat?'刚好持平':positive?'开始多赚':'仍在少赚',flat?'Break-even':positive?'Earning more':'Earning less');
  slider.value=String(Number((100*rate).toFixed(1)));panel.querySelector('[data-bundle-rate]').textContent=slider.value+'%';
  panel.querySelector('[data-bundle-added]').textContent='+¥'+perHundred(result.addedMargin);
  panel.querySelector('[data-bundle-net]').textContent=(positive?'+':'−')+'¥'+perHundred(result.marginLift);
  panel.querySelector('[data-bundle-sign]').dataset.bundleSign=flat?'flat':positive?'positive':'negative';
  const stress=centCheck({net:result});
  panel.querySelector('[data-cent-after]').textContent=(stress.after<0?'−':'+')+'¥'+perHundred(stress.after);
  const note=panel.querySelector('[data-cent-note]');
  if(stress.flips) words(note,'由盈转亏。先查实际处理费，再决定要不要扩大试验。','The gain flips to a loss. Check the actual cost before expanding the test.');
  else if(stress.after>0) words(note,'扣费后仍有增量。接下来要和没有优惠的顾客对比，看看多少人本来就会买齐。','A gain remains. Compare with a no-offer group to check how many would buy both anyway.');
  else words(note,'这笔处理费会加重亏损。先核对已有顾客的让利和新增购买。','Handling adds to the loss. Check discounts to existing buyers against new purchases.');
  const scale=simulateOne({...args,adoption:1}).addedMargin;
  panel.querySelector('[data-bundle-bar]').style.transform=`scaleX(${result.addedMargin/scale})`;
  panel.querySelector('[data-bundle-loss-bar]').style.transform=`scaleX(${result.existingLoss/scale})`;
  const amount=perHundred(result.marginLift),signed=(positive?'+':'−')+'¥'+amount;
  words(panel.querySelector('[data-bundle-status]'),flat?'当前假设下，新增毛利刚好抵消既有让利。':`未计处理费，每 100 个覆盖订单${positive?'多':'少'}赚 ¥${amount}。这是条件推演，仍需验证真实采纳与成本。`,flat?'The added margin exactly offsets discounts.':`Before handling: ¥${amount} ${positive?'more':'less'} per 100 covered orders. Actual adoption and cost still require validation.`);
  words(panel.querySelector('[data-bundle-plan-result]'),`当前假设净增 ${signed} / 100 个覆盖订单。先核对口径，不能据此宣布上线。`,`The scenario gives ${signed} per 100 covered orders. Verify definitions before considering rollout.`);
  if(stressPanel.open){
   const after=(stress.after<0?'−':'+')+'¥'+perHundred(stress.after);
   words(panel.querySelector('[data-bundle-plan-result]'),`每百单基准 ${signed}，扣除 ¥1.00 处理费后 ${after}。试验前请核实成本和自然补齐比例。`,`Per 100 orders: ${signed} before handling, ${after} after ¥1.00. Check costs and organic completions.`);
  }
  if(animate||panel.dataset.edited)relay(panel,{rate,fee:stressPanel.open});
  press(buttons,buttons.find(b=>Number(b.dataset.bundleAdoption)===rate));
  if(animate)feedback(panel.querySelector('.preview-ledger-total'));
 }
 const stressPanel=panel.querySelector('.cent-proof');
 stressPanel.addEventListener('toggle',()=>{panel.dataset.edited='true';adoption(Number(slider.value)/100,false);if(stressPanel.open)feedback(stressPanel.querySelector('div'));});
 slider.disabled=false;slider.addEventListener('input',()=>{panel.dataset.edited='true';adoption(Number(slider.value)/100,false);});
 buttons.forEach(b=>{b.disabled=false;b.addEventListener('click',()=>adoption(Number(b.dataset.bundleAdoption),true));});
 adoption(Number(slider.value)/100,false);
}

if(root){
 const direction=root.querySelector('#showcaseDirection'),tabs=root.querySelector('.showcase-choices');
 const allTabs=[...tabs.querySelectorAll('[data-selected-id]')],panels=[...root.querySelectorAll('[data-preview]')];
 const stack=root.querySelector('.print-stack');
 const sheets=stack?[...stack.querySelectorAll('[data-sheet]')]:[];
 if(stack)mountPaperStack(stack);
 const presentation=()=>document.documentElement.hasAttribute('data-presentation');
 const material=!stack||presentation()?createShowcaseMotion(root):null;
 let previousFold=null;
 function fold(id){
  for(const sheet of sheets) sheet.open=sheet.dataset.sheet===id;
 }
 syncNextLinks();
 new MutationObserver(syncNextLinks).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-palette']});
 const pending=new Map(),loaders={
  'next-screen':async panel=>(await import('./next-screen-try.mjs?v=20261224-next2')).initNextScreen(panel,{words,reduced,relay,syncNextLinks}),
  'first-flight':async panel=>(await import('./flight-try.mjs')).initFlight(panel,{words,feedback,relay}),
  menu:async panel=>(await import('./menu-try.mjs?v=1220')).initMenu(panel,{words,feedback}),'trust':initEval,'taste':initTaste,'shared-choice':initShared,'bundles':initBundle,'commute':initCommute,'execution':initExecution,'rag':initRag};
 function activate(id,announce=true,openSheet=true){
  const tab=allTabs.find(tab=>tab.dataset.selectedId===id);if(!tab||tab.hidden)return;
  const previous=allTabs.find(item=>item.getAttribute('aria-selected')==='true')?.dataset.selectedId;
  allTabs.forEach(item=>{const active=item===tab;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;});
  panels.forEach(panel=>panel.hidden=panel.dataset.preview!==id);
  const panel=panels.find(panel=>panel.dataset.preview===id);
  if(openSheet)fold(id);
  material?.sync();
  if(announce){words(root.querySelector('#showcaseStatus'),`已展示 ${tab.querySelector('strong').dataset.zh}`,`Showing ${tab.querySelector('strong').dataset.en}`);if(previous!==id)material?.enter(panel,previous);}
  if(!pending.has(id))pending.set(id,Promise.resolve().then(()=>loaders[id](panel)).catch(()=>{
   // Static examples and real destinations still work when an enhancement cannot load.
   pending.delete(id);words(panel.querySelector('.preview-outcome'),'互动暂时不可用；可以打开下方完整工具继续体验。','This preview could not load. Open the full tool below to continue.');
  }));
 }
 for(const sheet of sheets){
  const cover=sheet.querySelector('summary');
  cover.addEventListener('click',event=>{
   if(presentation()||event.defaultPrevented)return;
   event.preventDefault();
   const opening=!sheet.open;
   if(opening)activate(sheet.dataset.sheet);else sheet.open=false;
   if(hashId())history.replaceState(history.state,'',location.pathname+location.search+(opening?'#print-'+sheet.dataset.sheet:'#selected'));
   cover.focus({preventScroll:true});
   cover.scrollIntoView({block:'start',behavior:'instant'});
  });
 }
 // Native fragment navigation, find-in-page and restored details can also open a sheet.
 stack?.addEventListener('toggle',event=>{
  const sheet=event.target;
  if(sheet.matches('[data-sheet]')&&sheet.open)activate(sheet.dataset.sheet,false,false);
 },true);
 new MutationObserver(()=>{
  if(presentation()){
   previousFold=sheets.find(s=>s.open)?.dataset.sheet||null;
   activate(allTabs.find(t=>t.getAttribute('aria-selected')==='true')?.dataset.selectedId||sheets[0].dataset.sheet,false);
  }else fold(previousFold);
 }).observe(document.documentElement,{attributes:true,attributeFilter:['data-presentation']});
 allTabs.forEach(tab=>{
  tab.addEventListener('click',event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();activate(tab.dataset.selectedId);});
  tab.addEventListener('keydown',event=>{
   const ordered=[...tabs.children].filter(item=>!item.hidden&&item.matches('[data-selected-id]')),index=ordered.indexOf(tab),mobile=matchMedia('(max-width: 900px)').matches;
   const delta={ArrowRight:1,ArrowLeft:-1,ArrowDown:mobile?2:1,ArrowUp:mobile?-2:-1}[event.key];
   let next;if(event.key==='Home')next=ordered[0];else if(event.key==='End')next=ordered.at(-1);else if(delta)next=ordered[(index+delta+ordered.length)%ordered.length];
   if(next){event.preventDefault();activate(next.dataset.selectedId);next.focus({preventScroll:true});}
   if(event.key===' '){event.preventDefault();activate(tab.dataset.selectedId);}
  });
 });
 const indexBar=root.querySelector('.print-jumps');
 const offer=root.querySelector('#decision-studio');
 const stage=root.querySelector('.showcase-shell');
 syncFlightLinks();
 new MutationObserver(syncFlightLinks).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-palette']});
 function arrange(){
  const order=direction.selectedOptions[0].dataset.order.split(',');
  if(offer&&stage){
   if(direction.value==='life')stage.before(offer);
   else stage.after(offer);
  }
  for(const s of sheets)s.hidden=!order.includes(s.dataset.sheet);
  for(const c of indexBar.children)c.hidden=!order.includes(c.dataset.routeCard);
  allTabs.forEach(tab=>{tab.hidden=!order.includes(tab.dataset.selectedId);});
  for(const id of order){
   tabs.append(allTabs.find(tab=>tab.dataset.selectedId===id));
   if(stack){
    stack.append(sheets.find(sheet=>sheet.dataset.sheet===id));
    indexBar.append(indexBar.querySelector('[data-route-card="'+id+'"]'));
   }
  }
  // Keep hidden sheets last so sticky offsets and keyboard order follow the paper stack.
  for(const sheet of sheets)if(sheet.hidden)stack.append(sheet);
  return order;
 }
 function showWork(id){
  if(!id||presentation())return;
  const target=sheets.find(sheet=>sheet.dataset.sheet===id);
  if(!target)return;
  if(target.hidden){
   const match=[...direction.options].find(option=>option.dataset.order.split(',').includes(id));
   if(!match)return;
   direction.value=match.value;arrange();
  }
  activate(id);
  target.querySelector('summary').focus({preventScroll:true});
  target.scrollIntoView({block:'start',behavior:'instant'});
 }
 direction.addEventListener('change',()=>{
  const order=arrange();if(!presentation())fold(null);activate(order[0],true,presentation());
  if(hashId())history.replaceState(history.state,'',location.pathname+location.search+'#selected');
 });
 indexBar.addEventListener('click',event=>{
  const jump=event.target.closest('a[data-jump]');
  if(!jump||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  if(location.hash!==jump.hash)history.pushState(history.state,'',jump.hash);
  showWork(jump.dataset.jump);
 });
 window.addEventListener('hashchange',event=>{
  if(location.hash==='#selected'&&!presentation()&&printIds.has(new URL(event.oldURL).hash.slice(1)))fold(null);
  else showWork(hashId());
 });
 const syncOrientation=()=>tabs.setAttribute('aria-orientation',matchMedia('(max-width: 900px)').matches?'horizontal':'vertical');
 matchMedia('(max-width: 900px)').addEventListener('change',syncOrientation);syncOrientation();
 const track=new URLSearchParams(location.search).get('track');
 if([...direction.options].some(opt=>opt.value===track))direction.value=track;
 const initial=arrange()[0];
 if(hashId()&&new URLSearchParams(location.search).get('present')!=='1')showWork(hashId());
 else activate(initial,false,presentation());
}

// One shared, native dialog; original image links remain useful without JavaScript.
let dialog,lastImageTrigger;
function imageDialog(){
 if(dialog)return dialog;dialog=document.createElement('dialog');dialog.className='project-image-dialog';
 dialog.setAttribute('aria-labelledby','projectImageCaption');
 dialog.innerHTML='<div class="project-image-toolbar"><p id="projectImageCaption"></p><button type="button" class="project-image-close" autofocus><span data-zh="关闭" data-en="Close">关闭</span><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5"/></svg></button></div><div class="project-image-body"><img alt=""><p class="project-image-error" hidden></p></div><a class="project-image-original" target="_blank" rel="noopener"><span data-zh="单独打开原图" data-en="Open original image">单独打开原图</span> ↗</a>';
 document.body.append(dialog);
 const close=()=>dialog.close();dialog.querySelector('button').addEventListener('click',close);
 dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
 dialog.addEventListener('close',()=>{
   document.documentElement.classList.remove('project-image-open');
   lastImageTrigger?.focus({preventScroll:true});
   if(history.state?.portfolioImage===lastImageTrigger?.closest('[data-project-id]')?.id)history.back();
 });
 dialog.querySelector('img').addEventListener('error',()=>{dialog.querySelector('img').hidden=true;const error=dialog.querySelector('.project-image-error');error.hidden=false;words(error,'图片未能载入。可关闭预览，继续打开完整 Demo。','The image could not load. Close this preview to continue to the full demo.');});
 return dialog;
}
function openProjectImage(link,remember){
 if(!link||dialog?.open)return;
 const modal=imageDialog(),img=modal.querySelector('img');lastImageTrigger=link;
 words(modal.querySelector('#projectImageCaption'),link.dataset.previewCaption,link.dataset.previewCaptionEn);
 translate(modal);img.hidden=false;modal.querySelector('.project-image-error').hidden=true;
 img.alt=en()?link.dataset.previewCaptionEn:link.dataset.previewCaption;img.src=link.href;modal.querySelector('.project-image-original').href=link.href;
 document.documentElement.classList.add('project-image-open');modal.showModal();
 const id=link.closest('[data-project-id]')?.id;
 if(remember&&id){try{history.pushState({...history.state,portfolioImage:id},'');}catch{}}
}
document.addEventListener('click',event=>{
 const link=event.target.closest('[data-preview-image]');
 if(!link||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||typeof HTMLDialogElement==='undefined')return;
 event.preventDefault();openProjectImage(link,true);
});
function restoreProjectImage(){
 const id=history.state?.portfolioImage;
 if(id)openProjectImage(document.getElementById(id)?.querySelector('[data-preview-image]'),false);
 else if(dialog?.open)dialog.close();
}
window.addEventListener('popstate',restoreProjectImage);
if(history.state?.portfolioImage)restoreProjectImage();
document.addEventListener('error',event=>{if(event.target.matches?.('.project-preview img'))event.target.closest('.project-preview').classList.add('preview-image-failed');},true);
// A cached image may have failed before the module registered its capture listener.
document.querySelectorAll('.project-preview img').forEach(img=>{if(img.complete&&!img.naturalWidth)img.closest('.project-preview').classList.add('preview-image-failed');});
// Static cards remain readable when JavaScript is unavailable, including the poker group.
document.documentElement.classList.add('showcase-enhanced');
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.05});
 document.querySelectorAll('.project-library .reveal').forEach(el=>{if(reduced())el.classList.add('visible');else observer.observe(el);});
}
