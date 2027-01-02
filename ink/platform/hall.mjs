import {route,say} from '../scenery.mjs'
import {atlasesReady} from '../scenic.mjs'
import {pen} from './pixels.mjs'
import {goldPoster,arriveAtStops,download,fairground} from './prizes.mjs'
import {mailScene,signalScene,snapScene,nightScene} from './scenes.mjs'
import {startRails,till,flight,trace,switches} from './rules.mjs'
import {airMail,signalBox,windowSeat,bento} from './play.mjs'

const titles=[['风中投递','Air mail'],['雾都调度','Signal box'],['车窗里的猫','Window seat'],['末班便当','Last bento']]
const verbs=[['调角度，送出纸飞机','Glide into the postbox'],['转铁轨，先去取证','Turn the rails for proof'],['按快门，印明信片','Catch a cat on film'],['给六盒便当定价','Price six bentos']]
const neon=['#5be4cf','#84b9ff','#ff8064','#ffc84b']
const keys=['wind-mail','signal-box','window-cat','night-market']
const mounts=[airMail,signalBox,windowSeat,bento]
const previews=[mailScene,signalScene,snapScene,nightScene]
const full=['/commute-compare/','/agent-bench/','/tasteroom/?direction=swiss','/bundle-lab/simulate/']
const see=[['通勤比较器','Commute'],['Agent 执行评测台','Agent bench'],['偏爱实验室','TasteRoom'],['套餐推演','Bundle Lab']]
const count=[4,3,3,3]
const marks=n=>'<span class="mid-stars" aria-label="'+n+' / 3"><span aria-hidden="true">'+'★'.repeat(n)+'</span><i aria-hidden="true">'+'☆'.repeat(3-n)+'</i></span>'
const focus=el=>el?.focus({preventScroll:true})
const pad=n=>String(n).padStart(2,'0')
const root=document.documentElement
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||root.dataset.motion==='reduce'||document.getElementById('rail-still')?.getAttribute('aria-pressed')==='true'
const hidden=()=>document.hidden||root.hasAttribute('data-review-hidden')
const btn=(attr,label,cls='')=>'<button type="button" '+attr+' class="'+cls+'">'+label+'</button>'
function controls(q,signal,trigger){
 q.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||!q.open)return
  if(e.key==='Escape'||e.key==='Tab'||e.target.closest('.mid-report'))return
  if(e.target.matches('.to-head *')&&!e.target.closest('.to-body'))return
  if(e.target.matches('input')&&e.key!==' '&&e.key!=='Enter')return
  if(e.key===' '&&e.target.matches('button:not(.mid-go)'))return
  if(trigger(e.key,e))e.preventDefault()
 },{signal})
}
// Each visit owns at most one clock. Swapping the screen ends every listener,
// frame and pending paint from the previous screen before the next one starts.
function screen(host,kind,title,content,back){
 const {body,dialog,show,t,mount}=host
 show(title,content)
 dialog.dataset.midway=kind
 const $$=selector=>[...body.querySelectorAll(selector)]
 const $=selector=>body.querySelector(selector)
 const head=dialog.querySelector('.to-head')
 if(back){
  head.insertAdjacentHTML('afterbegin',btn('data-cab-nav','‹ <span>'+t('游戏厅','Arcade')+'</span>'))
  head.firstElementChild.onclick=back
 }
 const controller=new AbortController(),{signal}=controller
 let clock=0,prev=0,draw=()=>{},hertz=0,stopped=false,step=0
 function loop(ms){
  clock=0
  if(!dialog.open||stopped||hidden())return
  if(!prev||ms-prev+1>=1000/hertz){
   const dt=prev?Math.min((ms-prev)/1000,.064):0
   step+=dt;prev=ms
   draw(step,dt)
  }
  if(hertz&&!clock&&!stopped)clock=requestAnimationFrame(loop)
 }
 function start(){
  prev=0
  if(!clock&&!hidden()&&!stopped&&hertz)clock=requestAnimationFrame(loop)
 }
 function rate(n){if(hertz===n)return;hertz=n;if(n)start();else{cancelAnimationFrame(clock);clock=0}}
 function animate(fn,hz=0){draw=fn;draw(step,0);rate(hz)}
 const onHide=()=>{if(hidden()){prev=0;cancelAnimationFrame(clock);clock=0}else start()}
 document.addEventListener('visibilitychange',onHide,{signal})
 const observer=new MutationObserver(onHide)
 observer.observe(root,{attributeFilter:['data-review-hidden']})
 mount(()=>{stopped=true;cancelAnimationFrame(clock);observer.disconnect();controller.abort()})
 return {$,$$,signal,animate,rate,refresh:()=>{if(!stopped)draw(step,0)},keys:f=>controls(dialog,signal,f)}
}
function snapshot(i,time){
 const state={level:0,phase:'ready',price:12,history:[],x:85,elapsed:0,tiles:startRails(0)}
 if(i===0){state.path=flight(0,38);state.phase='flying';state.elapsed=.12+time%2.2}
 if(i===1){
  state.tiles=switches[0].rail
  state.run=trace(0,state.tiles)
  state.q=(time*3.1)%(state.run.way.length+3)
  state.phase=state.q>state.run.way.length+1.9?'won':'running'
 }
 if(i===2)state.x=120+Math.sin((time-1)*1.3)*63
 if(i===3){state.ledger=till(0,[]);state.price=[8,12,16][Math.floor(time/2)%3]}
 return state
}
export function arcade(host){
 const {body,panorama,t,scores,seen,award,city,sound,storeOK,visit,startGame}=host
 const amount=()=>scores.reduce((a,b)=>a+b,0)
 function hall(backAt=city()){
  const fullSet=seen()===4
  const html='<div class="mid-hall"><canvas class="mid-sky" aria-hidden="true" width="480" height="270"></canvas>'+
   '<header class="mid-marquee"><span aria-hidden="true">★</span><h2>'+t('四城游艺场','Station arcade')+'</h2><span aria-hidden="true">★</span></header>'+
   '<div class="mid-machines" role="group" aria-label="'+t('选择任意一台街机','Select a machine')+'">'+route.map((v,i)=>
    '<button type="button" class="mid-machine" data-machine="'+i+'" style="--neon:'+neon[i]+'">'+
    '<span class="mid-sign"><small>'+v.code+'</small><strong>'+say(titles[i])+'</strong></span>'+
    '<span class="mid-tube"><canvas width="360" height="180" aria-hidden="true"></canvas></span>'+
    '<span class="mid-city">'+say(v.name)+' <span aria-hidden="true">·</span> '+t(['投递','解谜','摄影','经营'][i],['Aim','Logic','Photo','Shop'][i])+'</span>'+
    '<span class="mid-stick" aria-hidden="true"><i></i><b></b><b></b></span>'+
    '<span class="mid-verb">'+say(verbs[i])+'</span>'+
    '<span class="mid-marque-score">'+marks(scores[i])+'<em>'+t('开玩','Play')+' ▸</em></span></button>'
   ).join('')+'</div>'+
   '<div class="mid-hall-foot">'+btn('data-old-dash','<span class="mid-cat-mark" aria-hidden="true"></span>'+t('猫咪赶车','Cat dash')+' →')+
   btn('data-gold','<span>'+t('金色专列','Golden express')+' '+(fullSet?'★':'')+'</span><b>'+ (fullSet?t('领取纪念票','Get pass')+' →':t('已通关 ','Cleared ')+seen()+'/4')+'</b>')+'</div></div>'+
   '<div class="mid-strip"><span>'+t('任选一站开玩。四站通关，首页换上金色专列。','Clear the four games in any order to turn the train gold.')+'</span><span>'+(storeOK()?t('本机纪录','Device best'):t('仅本次有效','Session only'))+' <b>★ '+amount()+'/12</b></span></div>'
  const room=screen(host,'hall',t('站台游戏厅','Platform arcade'),html)
  const {$,$$,keys,animate}=room
  const cabinets=$$('[data-machine]'),panels=cabinets.map(e=>pen(e.querySelector('canvas').getContext('2d')))
  const stage=pen($('.mid-sky').getContext('2d'))
  let selected=backAt
  function select(i){
   selected=i
   cabinets.forEach((el,j)=>el.toggleAttribute('data-here',i===j))
  }
  cabinets.forEach((el,i)=>{
   el.onclick=()=>{sound.tick();play(i)}
   el.onfocus=()=>select(i)
   el.onpointerenter=()=>select(i)
   el.onpointerleave=()=>{const focused=cabinets.indexOf(document.activeElement);if(focused>=0)select(focused)}
  })
  keys((key,e)=>{
   const i=cabinets.indexOf(e.target)
   if(i===-1)return
   const off=matchMedia('(max-width:720px)').matches?2:1
   const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-off,ArrowDown:off}[key]
   if(delta){focus(cabinets[(i+delta+4)%4]);return true}
  })
  $('[data-old-dash]').onclick=()=>startGame(city())
  $('[data-gold]').onclick=()=>gold()
  select(backAt);focus(cabinets[backAt])
  let last=-1
  animate((time,dt)=>{
   fairground(stage,time)
   for(let i=0;i<4;i++){
    if(dt>0&&selected!==i&&last!==i)continue
    const u=i===selected?time:0
    previews[i](panels[i],panorama(i),snapshot(i,1+u),1+u)
   }
   last=selected
  },reduced()?0:12)
  Promise.all(atlasesReady).then(room.refresh)
 }
 function gold(){
  const ok=seen()===4
  const room=screen(host,'pass',t('金色专列','Golden express'),
   '<div class="mid-gold"><canvas data-express-print role="img" aria-label="'+t('四城纪念票预览','Four-city pass preview')+'"></canvas><div><h2 tabindex="-1">'+(ok?t('金色专列已到站','The express is here'):t('还差 '+(4-seen())+' 枚纪念章',(4-seen())+' stamps to go'))+'</h2>'+
    '<p>'+(ok?t('回到站台，看看开过桥的那列车。','Back at the platform, watch the train cross the bridge.'):t('每关拿到一颗星，就能盖一枚章。四站集齐，回首页搭金色专列。','One star earns a stamp. With all four, the train turns gold.'))+'</p>'+
    '<div class="mid-stat-list">'+route.map((v,i)=>btn('data-jump-game="'+i+'"','<span>'+say(v.name)+' · '+say(titles[i])+'</span>'+marks(scores[i])+' ↗')).join('')+'</div>'+
    (ok?btn('data-print-pass',t('存下纪念票','Save pass')+' · PNG ↓','mid-go'):'')+
    btn('data-board',ok?t('回到站台','Back to platform'):t('下一枚章','Next stamp')+' →',ok?'mid-link':'mid-go')+
    '<p role="status" class="mid-fine">'+(storeOK()?t('仅保存在本机','On this device only'):t('此浏览器只保留本次进度','Session only in this browser'))+'</p></div></div>',()=>hall())
  const {$,$$,signal}=room
  let print,paper
  function paint(){
   if(signal.aborted)return
   print=goldPoster(panorama,scores,t)
   const cv=$('[data-express-print]')
   if(ok&&!reduced())paper=goldPoster(panorama,scores,t,false)
   cv.width=print.width;cv.height=print.height
   const p=pen(cv.getContext('2d'))
   room.animate(time=>{
    if(paper&&!reduced()&&time<1.55)arriveAtStops(p,paper,time)
    else{p.ctx.drawImage(print,0,0);room.rate(0)}
   },paper?26:0)
  }
  paint()
  Promise.all(atlasesReady).then(()=>{if(!signal.aborted)paint()})
  $$('[data-jump-game]').forEach((v,i)=>v.onclick=()=>play(i))
  if(ok)$('[data-print-pass]').onclick=e=>save(print,'QY-Golden-Express.png',e.currentTarget,t)
  $('[data-board]').onclick=()=>{
   if(!ok)return play(scores.indexOf(0))
   visit(city())
   requestAnimationFrame(()=>document.dispatchEvent(new CustomEvent('train:celebrate')))
  }
  focus($('.mid-gold h2'))
 }
 function play(i,level=0){
  if(i<0||i>3)return hall()
  const room=screen(host,keys[i],say(route[i].name)+'　/　'+say(titles[i]),
   '<article class="mid-play" style="--neon:'+neon[i]+'"><div class="mid-brief"><h2 tabindex="-1"></h2><span class="mid-round">'+btn('data-new',t('换一局','Switch')+' '+pad(level+1)+'/'+pad(count[i])+' ↻')+'</span></div>'+
   '<div class="mid-stage"><canvas width="360" height="180" role="img" id="mid-screen"></canvas><div class="mid-overlay"></div></div>'+
   '<div class="mid-pad"></div><div class="mid-report" hidden></div>'+
   '<div class="mid-tail">'+btn('data-audio',t('音效','Sound'))+'<span class="mid-help"></span><span class="mid-best"></span></div></article>',()=>hall(i))
  const {$,signal}=room
  const cv=$('#mid-screen'),p=pen(cv.getContext('2d')),padEl=$('.mid-pad'),overlay=$('.mid-overlay'),result=$('.mid-report')
  const soundKey=$('[data-audio]')
  const toggle=()=>{
   soundKey.textContent=t('音效','Sound')+(sound.active?t(' · 开',' on'):t(' · 关',' off'))
   soundKey.setAttribute('aria-pressed',String(sound.active))
  }
  const best=()=>{$('.mid-best').innerHTML=(storeOK()?t('最佳 ','Best '):t('本次 ','Session '))+marks(scores[i])}
  toggle();best()
  if(!window.AudioContext)soundKey.hidden=true
  soundKey.onclick=()=>{sound.flip();toggle()}
  const another=()=>play(i,(level+1)%count[i])
  $('[data-new]').onclick=another
  function finish(n,title,note,options={}){
   if(signal.aborted||!result.hidden)return
   const first=award(i,n)
   if(n)sound.seal();else sound.tick(.11,.19)
   best()
   result.hidden=false;padEl.hidden=true;overlay.hidden=true
   const next=Array.from({length:4},(_,j)=>(i+j+1)%4).find(k=>!scores[k])
   result.innerHTML='<div class="mid-result">'+marks(n)+'<h3 tabindex="-1">'+title+'</h3></div>'+
    (options.receipt||'')+'<p aria-live="polite">'+note+'</p>'+
    '<div class="mid-ends">'+(options.photo?btn('data-download',t('保存这张照片','Save photo')+' ↓','mid-photo'):'')+
    (options.compare?btn('data-compare aria-pressed="false"',t('看另一条路','Other route')+' ⇄','mid-photo'):'')+
    btn('data-replay',t('再玩一遍','Retry')+' ↻')+
    (n?btn('data-forward',next==null?t('金色专列','Golden train')+' ★':t('下一站 · ','Next · ')+say(route[next].name)+' →','mid-go'):
     btn('data-reprice',t('试试另一种定价','Try new prices')+' →','mid-go'))+'</div>'
   if(options.photo)$('[data-download]').onclick=e=>save(options.photo(),'QY-Beijing-Window.png',e.currentTarget,t)
   if(first)result.querySelector('h3').textContent+='　'+t('金色专列已解锁','Gold train unlocked')
   const header=result.querySelector('h3'),original=header.textContent
   if(options.compare)$('[data-compare]').onclick=e=>{
    const compare=e.currentTarget,shortcut=compare.getAttribute('aria-pressed')!=='true'
    compare.setAttribute('aria-pressed',String(shortcut))
    result.toggleAttribute('data-alt',shortcut)
    header.textContent=shortcut?t('对照回放 · 下路漏取档案','Replay · The lower route missed the file'):original
    compare.textContent=(shortcut?t('看我的路线','My route'):t('看另一条路','Other route'))+' ⇄'
    result.querySelector('p').textContent=options.compare(shortcut)
   }
   const again=()=>play(i,level)
   $('[data-replay]').onclick=again
   if(n)$('[data-forward]').onclick=()=>next==null?gold():play(next)
   else $('[data-reprice]').onclick=options.retry||again
   $('.mid-help').innerHTML='<a target="_blank" rel="noopener" href="'+full[i]+'">'+t('相关作品 · ','Project · ')+say(see[i])+' ↗</a>'
   focus(result.querySelector('h3'))
   if(body.scrollHeight>body.offsetHeight+2)body.scrollTo({top:body.scrollHeight,behavior:'instant'})
  }
  function setup(brief,help,description,markup){
   $('.mid-brief h2').textContent=brief
   $('.mid-help').textContent=help
   cv.setAttribute('aria-label',description)
   padEl.innerHTML=markup
  }
  function state(v){cv.dataset.phase=v}
  const game={...room,p,cv,sky:()=>panorama(i),btn,t,sound,reduced,setup,finish,overlay,level,state}
  mounts[i](game)
  Promise.resolve(atlasesReady[i>>1]).then(room.refresh)
  if(!padEl.contains(document.activeElement))focus($('.mid-brief h2'))
 }
 return index=>index===-1?hall():play(index)
}
function save(canvas,name,button,t){
 download(canvas,name,ok=>{
  button.textContent=ok?t('已导出 PNG ↓','Saved PNG ↓'):t('重新导出 ↓','Try again ↓')
 })
}

