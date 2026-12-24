import { sample } from './sample.mjs'
import { readEntry, parseBudget, preflight, start, revise, acknowledge, review, confirm } from './rules.mjs'
import { getReplay } from './experiment.mjs'
import { receipt } from './receipt.mjs'
import { language, escape, money, icon, audience } from './copy.mjs'
import { poster, editor, button } from './proof.mjs'
import { application, results } from './ledger.mjs'

const $ = selector => document.querySelector(selector)
const root = document.documentElement
const sheet = $('#sheet')
const entry = readEntry(location.search)
const palettes = {frost:['象牙纸','Ivory'],copper:['深海','Deep sea'],mist:['赤砂','Red sand'],indigo:['苔原','Tundra']}
const blank = () => ({vote:null,hypothesis:false,choice:null,note:''})
let state = start(entry.plan)
let lang = entry.lang || (root.lang==='en'?'en':'zh')
let t = language(lang)
let decision = blank()
const check = () => preflight(state.plan,state.landing)
const nextIssue = () => check().blocked[0]?.code || ''
const compact = matchMedia('(max-width:740px)')
const view = {
  compact:compact.matches,
  stage:'edit', rawBudget:String(state.plan.budgetFen/100), focus:nextIssue(),
  original:false, diff:false, person:'returning', moving:false
}
const preferences = () => `lang=${lang}&palette=${root.dataset.palette}`
const announce = text => { $('#announce').textContent = text }
const savePreference = (key,value) => { try { localStorage.setItem(key,value) } catch {} }
const historyURL = 'https://github.com/AndyZhang666666/AndyZhang666666.github.io/commits/main/first-flight'
const sourceURL = 'https://github.com/AndyZhang666666/AndyZhang666666.github.io/tree/main/first-flight'

function chrome() {
  root.lang = lang==='en'?'en':'zh-CN'
  const title = t('首投之前','Before You Boost')
  document.title = title+' · '+t('广告校样与模拟回执','Ad proof and simulated receipt')
  $('#head').innerHTML = `<div class="bar shell">
    <a class="back" href="/?track=growth&${preferences()}#print-first-flight" aria-label="${t('返回作品卡','Back to project card')}">${icon('back')}<span>${t('返回作品卡','Back to project card')}</span></a>
    <div class="brand"><img src="art/mark.svg" width="32" height="32" alt="">${title}</div>
    <nav><a class="method-link" href="#method">${t('设计过程','Design notes')}</a>
      <label class="palette">${icon('palette',20)}<select id="palette" aria-label="${t('配色','Palette')}">${Object.entries(palettes).map(([id,name])=>`<option value="${id}" ${id===root.dataset.palette?'selected':''}>${t(...name)}</option>`).join('')}</select></label>
      ${button('lang',t('EN','中文'),'square')}
    </nav>
  </div>`
}

function method() {
  return `<details id="method"><summary>${t('设计过程','Design notes')}</summary>
    <div>
      <h2>${t('先让商家看见老客的账单','Start with a returning customer’s bill')}</h2>
      <p>${t('试想只给一个素材分数。商家依旧不知道哪句话不对，也不知道谁会多付钱。把成片和落地页放在一起，让老客用原价点出矛盾。切成新客只换视角，检查仍看广告原文。','A score cannot show who pays more or which words to change. The ad sits beside a returning customer’s bill. Switching to a new customer changes only the preview. The checker still examines the whole promise.')}</p>
      <h3>${t('分开检查承诺、位置与预算','Separate copy, placement and spend')}</h3>
      <p>${t('这是虚构的 AI 辅助制图失误样例。只核对预设文字和结构化规则，不做现场生成、识图或真实平台审核。主句要真实，必要条件要位于安全区。混合受众的浪费风险可以接受，模拟申请则必须本人确认。','This fictional example models mistakes in an AI-assisted creative. Local checks use preset text and geometry. There is no live generation, vision model or channel review. Accurate copy and visible terms are required. Accepting wasted impressions is optional. Simulation always requires consent.')}</p>
      <p>${t('在 1080 × 1920 原图中，安全区从 (64, 128) 到 (1016, 1584)。资格条底边从 1740 移到 1490，才能避开平台操作栏。','On a 1080 × 1920 canvas the safe area runs from (64, 128) to (1016, 1584). Moving the bottom of the strip from 1740 to 1490 clears the controls.')}</p>
      <h3>${t('把决定留给商家','Leave the decision with the merchant')}</h3>
      <p>${t('先让人对投放组表态，再揭开对照。分开解释随机波动和回本人数，允许写下不同意见。观察商家能否指出谁会被误导、为何不能把所有订单都算新增，仍待真人验证。','Make a call before seeing the control. Sampling uncertainty and break-even are separate questions. Merchants can disagree. Testing whether people can identify the misled audience and explain incremental buyers is pending.')}</p>
      <a href="${sourceURL}" target="_blank" rel="noopener">${t('查看源码','View source')} ↗</a>　<a href="${historyURL}" target="_blank" rel="noopener">${t('提交记录','Commit history')} ↗</a>
    </div>
  </details>`
}

function render(focus='',jump=false) {
  const {stage}=view
  const index=['edit','review','read','decision'].indexOf(stage)
  const active=document.activeElement
  const last=active?.dataset.act
  const detailsOpen=$('#method')?.open
  const formulaOpen=$('.results details')?.open
  const stages=t(['校对广告','审阅申请','查看回执','记录决定'],['Ad proof','Review','Receipt','Decision'])
  const body=stage==='edit'?editor(state,t,view,check()):stage==='review'?application(state.snapshot,t):results(state,decision,t,stage==='decision')
  $('#main').innerHTML=`<div class="bar progress">
    <ol>${stages.map((title,i)=>`<li ${index===i?'aria-current="step"':''} class="${i<index?'done':''}"><span>${i<index?icon('check',14):i+1}</span>${title}</li>`).join('')}</ol>
    <small>${icon('lock',16)}${t('仅本地模拟 · 不发布，不扣费','Local simulation · No ads or charges')}</small>
  </div>${body}`
  if(formulaOpen && $('.results details')) $('.results details').open=true
  $('#foot').innerHTML=`<div class="bar">
    <div>${stage==='edit'?button('source',t('示例规则','Sample offer')+' · '+state.landing.id+icon('down',15),'text'):stage!=='review'?button('edit',icon('back')+t('返回编辑','Edit proof'),'text'):''}
      <small>${t('虚构样例','Fictional sample')} · ${t('修订','Rev.')} ${state.revision}</small>
    </div>
    <div>${index>1?button('export',icon('save')+t('暂缓与导出','Pause & export'),'text'):''}
      <a href="#method">${t('设计过程','Design notes')}</a>
      <a href="${sourceURL}" target="_blank" rel="noopener">${t('源码','Source')} ${icon('arrow',15)}</a>
    </div>
  </div>${method()}`
  $('#method').open=detailsOpen||location.hash==='#method'
  view.moving=false
  if (jump) {
    $('#main').focus({preventScroll:true})
    window.scrollTo({top:0,behavior:'instant'})
  } else {
    const target = (focus && $(focus)) || (last && $(`[data-act="${last}"]`)) || (last && $('.primary'))
    target?.focus({preventScroll:true})
  }
  announce([$('h1')?.textContent,$('.count')?.textContent].filter(Boolean).join(' '))
}

function change(patch,landing=state.landing) {
  const next=revise(state,patch,landing)
  if (next!==state) {
    decision=blank()
    state=next
    view.focus=nextIssue()
    view.diff=false
  }
}
function go(stage) {
  view.stage=stage
  view.diff=false
  view.original=false
  render('',true)
}
function modal(title,body) {
  sheet.innerHTML=`<div class="bar"><h2 id="sheet-title">${title}</h2>${button('close',icon('close',22),'square',`aria-label="${t('关闭','Close')}"`)}</div>${body}`
  sheet.showModal()
}
function exportDialog() {
  const content=receipt(state,{...decision,rawBudget:view.rawBudget},lang)
  modal(content.split('\n')[0].slice(2),`<textarea id="output" rows="12" aria-label="Markdown" readonly>${escape(content)}</textarea>
    <p class="hint" role="status" id="copy-state">${t('只保存在你的设备上。刷新会清空本次修改。','Only on this device. Reloading clears this session.')}</p>
    <div class="actions">${button('download',icon('save')+t('下载 Markdown','Download Markdown'),'primary')}${button('copy',t('复制','Copy'),'outline')}</div>`)
}
function sourceDialog() {
  modal(t('示例规则','Sample offer'),`<p>${t('模拟落地页失效，或改用同一活动的另一版页面。变更后需要重新审阅。','Try an expired page or another version of this offer. Each change requires a new review.')}</p>
    <div class="options">${button('restore',t('恢复示例规则','Restore sample offer')+' · lp-v1','outline')}
    ${button('alternate',t('切换落地页版本','Switch page version')+' · lp-v2','outline')}
    ${button('expire',t('模拟落地页失效','Simulate expired page'),'outline')}</div>`)
}

// A double-tap can land on a different button after a page transition.
// Never interpret its second tap as authorization or a first impression.
let transitionTap
document.addEventListener('click',async event=>{
  const btn=event.target.closest('button[data-act]')
  if(!btn||!btn.isConnected||btn.disabled)return
  const action=btn.dataset.act
  if (event.detail && transitionTap && event.timeStamp-transitionTap.time<400
      && Math.hypot(event.clientX-transitionTap.x,event.clientY-transitionTap.y)<14) return
  transitionTap = event.detail && ['review','confirm'].includes(action)
    ? {x:event.clientX,y:event.clientY,time:event.timeStamp} : null
  const {plan}=state
  switch(action) {
    case 'close':sheet.close();return
    case 'source':sourceDialog();return
    case 'zoom':modal(t('广告校样','Ad proof'),poster(plan,t,view));return
    case 'export':case 'finish':exportDialog();return
    case 'download': {
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([$('#output').value],{type:'text/markdown;charset=utf-8'}))
      link.download=`first-flight-r${state.revision}-${lang}.md`
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),2000)
      return
    }
    case 'copy':{
      const output=$('#output'), status=$('#copy-state')
      try { await navigator.clipboard.writeText(output.value);status.textContent=t('已复制','Copied') }
      catch { output.select();status.textContent=t('请手动复制或直接下载。','Copy the selected text or download it.') }
      return
    }
    case 'lang':
      lang=lang==='en'?'zh':'en'
      t=language(lang)
      savePreference('portfolio-language',lang)
      chrome()
      render('[data-act="lang"]')
      return
    case 'final': case 'original':view.original=action==='original';break
    case 'fresh': case 'returning':view.person=action;break
    case 'PROMISE':case 'CROP':{
      const fixed=action==='PROMISE'?plan.claim==='scoped':plan.crop==='safe'
      view.diff=false
      if(fixed){
        change(action==='PROMISE'?{claim:'everyone'}:{crop:'clipped'})
        view.moving=action==='CROP'
      } else if(action==='PROMISE'){
        view.diff=true
      } else {
        view.original=!view.original
      }
      view.focus=action
      break
    }
    case 'diff':view.diff=true;break
    case 'cancel':view.diff=false;break
    case 'apply':change({claim:'scoped'});view.original=false;break
    case 'move':change({crop:'safe'});view.original=false;view.moving=true;break
    case 'all':case 'new':case 'target':change({audience:action==='all'?'all':'new'});break
    case 'fix-budget':$('#budget').focus();$('#budget').select();return
    case 'alternate':case 'expire':case 'restore':
      if(sheet.open)sheet.close()
      change({},action==='alternate'?{...sample.landing,id:'lp-v2'}:action==='expire'?{...state.landing,available:false}:sample.landing)
      break
    case 'review':
      state=review(state)
      if(state.snapshot) go('review')
      return
    case 'confirm':
      state=confirm(state)
      go(state.confirmed?'read':'edit')
      return
    case 'edit':
      // Returning to the proof withdraws the old authorization even before an edit.
      state=Object.freeze({...state,snapshot:null,confirmed:null})
      view.focus=nextIssue()
      go('edit')
      return
    case 'standard':
      modal(t('比较标准配置','Compare recorded plan'),`<p>${t('将以下方案改回标准配置，需要再次确认。','Changing to the recorded plan requires a new confirmation.')}</p>
        <p>${audience(plan,t)} · ${money(plan.budgetFen)} · ${state.landing.id}<br>→ ${audience(sample.releasePlan,t)} · ${money(sample.releasePlan.budgetFen)} · ${sample.landing.id}</p>
        ${button('use-standard',t('改回标准配置','Use recorded plan'),'primary')}`)
      return
    case 'use-standard':
      sheet.close()
      change(sample.releasePlan,sample.landing)
      view.rawBudget=String(state.plan.budgetFen/100)
      go('edit');return
    case 'raise':case 'hold':case 'skip':
      if(!decision.vote&&getReplay(state.confirmed))decision.vote=action
      go('read');return
    case 'hypothesis':decision.hypothesis=!decision.hypothesis;render();announce($('.total')?.textContent);return
    case 'decide':go('decision');return
    case 'ledger':go('read');return
    case 'test':case 'pause':case 'expand':decision.choice=action;break
    default:return
  }
  render()
  if (['PROMISE','apply','diff','move','target','restore','alternate','expire'].includes(action)) {
    $('.primary')?.scrollIntoView({block:'nearest'})
  }
  if(action==='returning'||action==='fresh')announce($('.price')?.textContent)
  if(action==='final'||action==='original')announce($('.poster').getAttribute('aria-label'))
})
document.addEventListener('input',event=>{
  const field=event.target
  if(field.id==='budget') {
    // Preserve the input node and its selection while the mobile keyboard is open.
    view.rawBudget=field.value
    const cap=parseBudget(field.value)
    if (cap===state.plan.budgetFen) return
    change({budgetFen:cap})
    const update=document.createElement('template')
    update.innerHTML=editor(state,t,view,check())
    const incoming=update.content.querySelector('.inspection')
    const current=$('.inspection')
    const keep=current.querySelector('.plan')
    field.setAttribute('aria-invalid',String(cap===null))
    while(keep.previousSibling)keep.previousSibling.remove()
    while(keep.nextSibling)keep.nextSibling.remove()
    const plan=incoming.querySelector('.plan')
    while(plan.previousSibling)keep.before(incoming.firstChild)
    while(plan.nextSibling)keep.after(incoming.lastChild)
    $('.mount').replaceWith(update.content.querySelector('.mount'))
    $('.landing').replaceWith(update.content.querySelector('.landing'))
    $('#foot small').textContent=t('虚构样例','Fictional sample')+' · '+t('修订','Rev.')+' '+state.revision
    announce(cap===null?$('#range').textContent:$('#finding').textContent)
  }
  if(field.id==='note'){
    decision.note=field.value
    $('[data-act="finish"]').disabled=!decision.choice||!decision.note.trim()
  }
})
document.addEventListener('change',event=>{
  const field=event.target
  if(field.id==='palette'&&Object.hasOwn(palettes,field.value)){
    root.dataset.palette=field.value
    savePreference('palette',field.value)
    $('.back').href='/?track=growth&'+preferences()+'#print-first-flight'
  }
  if(field.id==='ack'){
    state=acknowledge(state,field.checked)
    render('#ack')
  }
})
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!sheet.open&&view.diff){view.diff=false;render('.primary')}
})
function anchor() {
  if(location.hash==='#method'){
    $('#method').open=true
    $('#method summary').focus()
    $('#method').scrollIntoView()
  }
}
document.addEventListener('click',event=>{
  if(event.target.closest('a[href="#method"]') && location.hash==='#method')anchor()
})
window.addEventListener('hashchange',anchor)
compact.addEventListener('change',()=>{
  view.compact=compact.matches
  if(view.stage==='edit')render()
})
chrome()
render()
anchor()
