import {entrance} from './platform/entry.mjs'
import {platformRenderer,speedFor,early,late} from './trackside.mjs'
import {feedback,installTrips} from './dispatch.mjs'
import {route,say} from './scenery.mjs'
import {panorama,drawCat} from './arcade.mjs'
const $=s=>document.querySelector(s)
const ui=document.documentElement
const en=()=>ui.lang==='en'
const t=(zh,eng)=>en()?eng:zh
const home=$('#top')
const store='qianyu:rail:postmarks:2'
const prizes='qianyu:rail:cats:1'
let bonus={}
let stamps={}
let available=true
try{
 const prior=JSON.parse(localStorage.getItem('qianyu:rail:postmarks:1')||'{}')
 const value=JSON.parse(localStorage.getItem(store)||'null')||Object.fromEntries(route.map(({key})=>[key,prior?.[key]==='work'?'work':null]))
 bonus=JSON.parse(localStorage.getItem(prizes)||'{}')||{}
 if(!bonus||typeof bonus!=='object'||Array.isArray(bonus))bonus={}
 for(const {key} of route)if(prior?.[key]==='play'&&!(key in bonus))bonus[key]=0
 for(const {key} of route)if(value&&['trip','work'].includes(value[key]))stamps[key]=value[key]
}catch{available=false}
const total=()=>Object.keys(stamps).length
const dialog=document.createElement('dialog')
dialog.id='ticket-office'
dialog.setAttribute('aria-labelledby','office-title')
dialog.innerHTML='<div class="booth"><div class="to-head"><strong id="office-title"></strong><button data-close aria-label="关闭 / Close" type="button">×</button></div><div class="to-body"></div></div>'
const toast=document.createElement('div')
toast.className='ticket-toast'
toast.setAttribute('role','status')
document.body.append(dialog,toast)
const label=$('#office-title'),body=dialog.querySelector('.to-body')
const city=()=>Math.max(0,route.findIndex(p=>p.key===$('.rail-land').dataset.place))
let timer,focusTarget,game=null,current=0,assist=false
function count(){
 document.querySelector('#top [data-rungo]')?.toggleAttribute('data-bonus',Object.keys(bonus).length>0)
 document.querySelectorAll('[data-owned]').forEach(v=>v.textContent=total()+'/4')
 route.forEach((item,i)=>{
   const v=!!stamps[item.key]
   document.querySelector('[data-stop="'+i+'"]')?.toggleAttribute('data-earned',v)
   document.querySelector('[data-sheet="'+item.id+'"]')?.toggleAttribute('data-earned',v)
 })
}
function reward(i,coins){
 const key=route[i].key
 bonus[key]=Math.max(Number(bonus[key])||0,coins)
 try{localStorage.setItem(prizes,JSON.stringify(bonus))}catch{available=false}
 count()
}
function earn(i,kind='work'){
 const info=route[i]
 if(!info||stamps[info.key])return
 stamps[info.key]=kind
 try{localStorage.setItem(store,JSON.stringify(stamps))}catch{available=false}
 count()
 if(kind==='trip')return
 clearTimeout(timer)
 toast.textContent=say(info.name)+t(' · 车票已盖章 ',' · Ticket stamped ')+total()+'/4'
 if(!available)toast.textContent+=t(' · 本次浏览有效',' · This visit only')
 toast.toggleAttribute('data-show',true)
 timer=setTimeout(()=>toast.removeAttribute('data-show'),matchMedia('(max-width:680px)').matches?1650:2300)
}
document.addEventListener('click',e=>{
 if(!e.isTrusted||!e.target.closest('#selected'))return
 const el=e.target.closest('button:not(:disabled),a')
 if(!el)return
 const i=['[data-taste-direction]','[data-eval-review],[data-eval-citation],[data-eval-locate]','[data-next-choice],[data-next-policy]','[data-bundle-adoption],[data-bundle-plan]'].findIndex(q=>el.matches(q))
 if(i>=0)earn(i)
})
document.addEventListener('input',e=>{if(e.isTrusted&&e.target.matches('#selected input[data-bundle-slider]'))earn(3)})
let midway
function show(title,view){
 midway?.stop()
 stopGame()
 dialog.removeAttribute('data-trip-station')
 label.textContent=title
 body.innerHTML=view
 if(!dialog.open){
  focusTarget=document.activeElement
  dialog.showModal()
  ui.setAttribute('data-booth','')
 }
 body.scrollTop=0
}
function visit(i){
 dialog.close()
 document.dispatchEvent(new CustomEvent('train:visit',{detail:i}))
 window.scrollTo({top:0,behavior:'instant'})
 requestAnimationFrame(()=>document.querySelector('[data-stop="'+i+'"]').focus({preventScroll:true}))
}
dialog.addEventListener('close',()=>{
 midway?.stop();stopGame();ui.removeAttribute('data-booth')
 if(focusTarget?.isConnected)focusTarget.focus({preventScroll:true})
})
dialog.addEventListener('click',e=>{
 if(e.target===dialog&&dialog.hasAttribute('data-boarding')){dialog.querySelector('[data-arrive]')?.click();return}
 if(e.target===dialog||e.target.closest('[data-close]'))dialog.close()
})
document.addEventListener('click',e=>{
 const opener=e.target.closest('[data-rungo],[data-book]')
 if(!opener)return
 const i=opener.dataset.forCity===undefined?city():Number(opener.dataset.forCity)
 if(opener.hasAttribute('data-rungo'))startGame(i);else showBook(i)
})
window.addEventListener('pagehide',()=>{if(dialog.open)dialog.close()})
const factor=3
function paintTicket(canvas,i){
 const station=route[i],arrived=stamps[station.key],p=station.sky
 const W=440,H=317
 canvas.width=W*factor;canvas.height=H*factor
 const ctx=canvas.getContext('2d')
 ctx.scale(factor,factor);ctx.imageSmoothingEnabled=false
 const box=(x,y,w,h,k)=>{ctx.fillStyle=k;ctx.fillRect(x,y,w,h)}
 const text=(v,x,y,face,colour,align='left')=>{ctx.fillStyle=colour;ctx.font=face;ctx.textAlign=align;ctx.fillText(v,x,y)}
 const base='#192b42',paper='#fff6dc',mono='Menlo, monospace',sans='"PingFang SC",sans-serif'
 box(0,0,W,H,paper)
 box(0,0,W,30,base)
 text('QY  /  ANDY ZHANG',13,20,'bold 13px '+mono,paper)
 text('BOARDING PASS    0'+(i+1)+' / 04',W-12,20,'bold 12px '+mono,station.tint,'right')
 const scene=panorama(i,true)
 ctx.drawImage(scene,0,9,440,215,0,30,440,189)
 if(station.key in bonus){
  ctx.save();ctx.translate(12,40);box(0,0,60,24,paper);box(1,1,58,22,base)
  ctx.scale(1.5,1.5);drawCat(ctx,3,2);ctx.restore()
  text('★ '+Number(bonus[station.key]||0),38,56,'bold 12px '+mono,'#ffdc48')
 }
 const badge=midway?.scores[i]
 if(badge){
  const x=414,y=42
  box(x-43,y-2,56,24,base)
  text('★'.repeat(badge)+'☆'.repeat(3-badge),x-15,y+14,'bold 14px '+sans,'#ffdc48','center')
 }
 const red='#c53224'
 box(0,218,W,2,base)
 for(let x=0;x<W;x+=9)box(x,227,5,1,'#baad97')
 text(say(station.name),14,263,'900 26px '+sans,base)
 text(say(station.place)+'  /  '+station.code,15,282,'bold 12px '+sans,base)
 text('andyzhang666666.github.io',15,304,'bold 11px '+mono,'#5f5347')
 ctx.save()
 ctx.translate(305,272);ctx.rotate(-.17)
 const ink=arrived?red:'#887c69'
 ctx.strokeStyle=ink;ctx.lineWidth=2
 ctx.beginPath();ctx.arc(0,0,36,0,Math.PI*2);ctx.stroke()
 ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,32,0,Math.PI*2);ctx.stroke()
 text('QY  0'+(i+1),0,-14,'bold 9px '+mono,ink,'center')
 box(-25,-9,50,1,ink)
 text(arrived?t('已到站','VISITED'):t('待盖章','OPEN'),0,5,'bold 12px '+sans,ink,'center')
 box(-25,10,50,1,ink)
 text(station.code,0,23,'bold 10px '+mono,ink,'center')
 ctx.restore()
 for(let x=356;x<426;x+=4){box(x,242,x%3===1?2.7:1,44,base);if(x%5===2)box(x+2,242,1,44,base)}
 text('QY-'+station.code,391,303,'bold 12px '+mono,base,'center')
 box(0,H-4,W,4,station.tint)
}
function showBook(i){
 current=i
 const copy=t('完成本站任务或操作精选作品即可盖章。猫咪赶车另送贴纸。','Finish the station task or try its project for a stamp. Cat Dash awards stickers.')
 show(t('车票夹','Ticket book')+'　'+total()+'/4','<div class="ticket-tabs">'+route.map((item,k)=>'<button type="button" data-city="'+k+'" aria-pressed="'+(k===i)+'">'+say(item.name)+(stamps[item.key]?' ✓':'')+'</button>').join('')+'</div><canvas id="stamp-card" role="img"></canvas><p class="ticket-notice"></p><div class="office-buttons"><button type="button" id="save-stamp" class="key-button">'+t('保存车票','Save ticket')+' ↓</button><button type="button" id="to-station">'+t('去这一站','Visit stop')+'</button><button type="button" id="to-work"></button></div>')
 function display(n){
  current=n
  const stop=route[n],status=stamps[stop.key]
  dialog.querySelectorAll('[data-city]').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===n)))
  const mid=midway?.scores[n]||0
  btn.textContent=t('本站街机 · ','Arcade · ')+t(['风中投递','雾都调度','车窗里的猫','末班便当'][n],['Air mail','Signal box','Window seat','Last bento'][n])+(mid?'  '+'★'.repeat(mid):'')+' →'
  paintTicket($('#stamp-card'),n)
  $('#stamp-card').setAttribute('aria-label',say(stop.name)+' · '+say(stop.place))
  $('#to-work').textContent=t('试试 ','Try ')+say(stop.label)+' ↗'
  dialog.querySelector('.ticket-notice').textContent=(status?t('已盖章 · ','Stamped · ')+(status==='work'?say(stop.label):t('四城画报','City journal'))+(total()===4?t('　四站集齐！','  All stops complete!'):''):copy)+(!available?t(' 进度只保留到离开当前页面。',' Progress is kept on this page only.'):'')
 }
 const tx=document.createElement('button')
 tx.type='button';tx.className='book-mission'
 tx.textContent=t('玩本站任务','Play this stop')
 tx.addEventListener('click',()=>trip.open(current))
 const btn=document.createElement('button')
 btn.type='button';btn.className='text-control arcade-seat'
 btn.onclick=()=>document.dispatchEvent(new CustomEvent('train:play',{detail:current}))
 dialog.querySelector('.office-buttons').after(btn)
 $('#to-station').after(tx)
 display(i)
 dialog.querySelectorAll('[data-city]').forEach((el,k)=>el.onclick=()=>display(k))
 $('#save-stamp').onclick=()=>{
  const a=document.createElement('a')
  a.download='Andy-Zhang-'+route[current].code+'.png';a.href=$('#stamp-card').toDataURL('image/png')
  a.click()
 }
 $('#to-station').onclick=()=>visit(current)
 $('#to-work').onclick=()=>{
  const i=current;dialog.close()
  document.dispatchEvent(new CustomEvent('train:visit',{detail:i}))
  requestAnimationFrame(()=>{document.querySelector('[data-door="'+route[i].id+'"]').click()})
 }
 dialog.querySelector('[data-city="'+i+'"]').focus({preventScroll:true})
}
function stopGame(){
 if(!game)return
 cancelAnimationFrame(game.frame)
 game=null
}
function startGame(index){
 const place=route[index]
 const cityName=say(place.name)
 show(t('猫咪赶车','Cat dash')+'　/　'+cityName,
  '<div class="cat-head"><span>'+t('第 ','Stop ')+(index+1)+' / 4'+t(' 站','')+'</span><div class="track-progress" aria-hidden="true"><i></i></div><span class="counter"></span></div>'+
  '<div class="run-view"><canvas width="304" height="135" id="runway" aria-label="'+t('帮小猫跳过行李，收集车票','Jump over two suitcases and collect the tickets')+'"></canvas>'+
  '<div class="run-signal" aria-hidden="true"></div></div><p class="run-prompt" role="status"></p>'+
  '<div class="office-buttons"><button type="button" id="run" class="key-button"></button><button type="button" id="run-pause" disabled></button><button type="button" id="game-book">'+t('看车票','Tickets')+' ↗</button></div>'+
  '<small class="game-how">'+t('行李进入黄线时，点画面或按空格跳。躲过两件行李，给车票贴上小猫。','Tap or press Space as a bag crosses the yellow strip. Clear both bags for a cat sticker.')+'</small>'+
  '<div class="dash-options"><button type="button" data-assist></button><button type="button" data-fx></button><span class="local-best"></span><button type="button" data-midway>'+t('游戏厅','Arcade')+'</button></div>')
 const cv=$('#runway'),render=platformRenderer(cv,panorama(index),place,index)
 const go=$('#run'),pause=$('#run-pause'),note=body.querySelector('.run-prompt'),count=body.querySelector('.counter')
 const switcher=body.querySelector('[data-assist]'),fx=body.querySelector('[data-fx]'),bar=body.querySelector('.track-progress i'),signal=body.querySelector('.run-signal'),record=body.querySelector('.local-best')
 const catX=51,lift=181,gravity=409
 const spans=[204,204+[158,137,176,149][index]]
 const fresh=()=>({x:0,y:0,vy:0,last:0,bag:0,coins:0,hit:-1,flash:0,clock:0,land:0,buffer:0,reason:'late',leaptAt:-1})
 const g=game={state:'ready',frame:0,...fresh()}
 function optionText(){
  switcher.setAttribute('aria-pressed',String(assist))
  switcher.textContent=assist?t('慢速','Relaxed'):t('标准速度','Normal')
  fx.setAttribute('aria-pressed',String(sound.active))
  fx.textContent=t('音效','Sound')+(sound.active?t(' · 开',' on'):t(' · 关',' off'))
  record.textContent=!available?t('本次有效','This visit'):(place.key in bonus?t('本站纪录 ','Best ')+Number(bonus[place.key])+' / 2':place.code)
 }
 switcher.onclick=()=>{assist=!assist;optionText();go.focus({preventScroll:true})}
 fx.onclick=()=>{sound.flip();optionText();go.focus({preventScroll:true})}
 if(!window.AudioContext)fx.hidden=true
 function paint(){
  const gap=spans[g.bag]-g.x-catX
  const live=g.state==='running'&&gap<=early&&gap>=late&&g.y<=0&&!g.vy
  render(g,spans,catX,live)
  bar.style.transform='scaleX('+Math.min(1,g.x/(spans[1]+59)).toFixed(3)+')'
  if(count.textContent!=='★ '+g.coins+' / 2')count.textContent='★ '+g.coins+' / 2'
  if(g.state==='running'&&go.dataset.live!==String(live)){
   go.dataset.live=String(live)
   go.textContent=live?t('现在跳！','Jump now!'):t('跳跃 ↑','Jump ↑')
   signal.textContent=live?t('跳！','Jump!'):''
  }
 }
 function state(s){
  g.state=s;cv.dataset.state=s;g.last=0;go.dataset.live='false'
  optionText()
  signal.textContent=({paused:t('暂停','Paused'),failed:t('再试一次','Try again'),won:t('赶上啦！','All aboard!')})[s]||''
  if(s==='won')sound.seal()
  if(s==='failed')sound.tick(.095,.24)
  pause.disabled=!['running','paused'].includes(s)
  pause.textContent=s==='paused'?t('继续','Resume'):t('暂停','Pause')
  go.textContent={ready:t('出发 →','Start →'),running:t('跳跃 ↑','Jump ↑'),paused:t('继续','Resume'),failed:t('再试一次','Try again'),won:t('下一站 →','Next stop →')}[s]
  note.textContent={ready:t('小猫要赶上开往','Catch the train to ')+cityName+t('的列车。','.'),running:t('看准地上的黄色标记。','Watch the yellow strip.'),paused:t('列车等你回来。','The train will wait.'),failed:g.reason==='early'?t('起跳早了一点，等行李碰到黄线。','A little early. Wait for the bag to reach the yellow strip.'):t('晚了一步。行李刚碰到黄线时就跳。','A touch late. Jump just as the bag reaches the yellow strip.'),won:cityName+t(' · 赶上列车！车票已贴上猫咪贴纸。',' · You caught the train! A cat sticker for your ticket.')+' ★ '+g.coins+'/2'}[s]
  cancelAnimationFrame(g.frame)
  if(s==='running')g.frame=requestAnimationFrame(step)
  paint()
 }
 function step(now){
  if(game!==g||g.state!=='running')return
  const dt=Math.min(.035,(now-(g.last||now))/1000);g.last=now;g.clock+=dt;g.flash=Math.max(0,g.flash-2.8*dt)
  g.land=Math.max(0,g.land-dt)
  const delta=assist?dt*.68:dt
  g.x+=speedFor(index)*delta
  g.y+=g.vy*delta-.5*gravity*delta*delta;g.vy-=gravity*delta
  if(g.y<=0){if(g.vy < -45)g.land=.14;g.y=0;g.vy=0}
  if(g.buffer>0 && g.y===0)leap()
  g.buffer=Math.max(0,g.buffer-dt)
  const gap=spans[g.bag]-g.x-catX
  if(g.bag<2){
   if(gap<=11&&gap>=-13){
    if(g.y<12){
     if(g.leaptAt===g.bag && g.vy<=0)g.reason='early'
     state('failed');return
    }
    if(g.hit!==g.bag&&g.y>23){g.coins++;g.hit=g.bag;g.flash=1;sound.tick(.045,.17)}
   }
   if(gap< -14)g.bag++
  }else if(g.x>spans[1]+59){reward(index,g.coins);state('won');return}
  paint()
  g.frame=requestAnimationFrame(step)
 }
 function leap(){
  g.buffer=0;g.vy=lift;g.leaptAt=g.bag;g.land=0;sound.tick(.06,.12)
 }
 function jump(){
  if(g.state==='won'){
   const next=(index+1)%4;document.dispatchEvent(new CustomEvent('train:visit',{detail:next}));startGame(next);return
  }
  if(g.state==='failed'){Object.assign(g,fresh())}
  if(g.state!=='running'){state('running');go.focus({preventScroll:true});return}
  if(g.y===0)leap();else if(g.vy<0)g.buffer=.11
 }
 g.jump=jump;g.pause=()=>{if(g.state==='running')state('paused')}
 pause.onclick=()=>state(g.state==='paused'?'running':'paused')
 go.onclick=jump;cv.onclick=jump
 $('#game-book').onclick=()=>showBook(index)
 state('ready');go.focus({preventScroll:true})
}
dialog.addEventListener('keydown',e=>{
 if(!game||!['Space','ArrowUp'].includes(e.code))return
 if(e.code==='Space'&&e.target.matches('button:not(#run)'))return
 e.preventDefault()
 if(!e.repeat)game.jump()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)game?.pause()})
new MutationObserver(()=>{if(ui.hasAttribute('data-review-hidden'))game?.pause()}).observe(ui,{attributeFilter:['data-review-hidden']})
count()

const sound=feedback()
const trip=installTrips({sound,dialog,home,body,show,showBook,city,earn,route,t,available:()=>available,panorama})

midway=entrance({dialog,home,body,t,show,city,sound,panorama,startGame,showBook,visit})
