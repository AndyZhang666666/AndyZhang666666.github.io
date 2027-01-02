// Boot stays tiny on a CV visit. Load game art, controls and rules at the first play.
const keys=['wind-mail','signal-box','window-cat','night-market']
const saveKey='qianyu:rail:platform:1'
export function entrance(host){
 const {dialog,home,body,t,show,city}=host
 const launch=home.querySelector('[data-midway]')
 const scores=[0,0,0,0]
 const seen=()=>scores.filter(Boolean).length
 let writable=true,active=null,version=0,arcade
 try{
  const a=JSON.parse(localStorage.getItem(saveKey))
  if(Array.isArray(a))scores.forEach((_,i)=>{if(Number.isInteger(a[i])&&a[i]>0&&a[i]<=3)scores[i]=a[i]})
 }catch{writable=false}
 function refresh(){
  launch.title=t('四城小游戏 · 集齐四枚纪念章，解锁金色列车','Play all four to unlock the golden train')+'  '+seen()+'/4'
  home.querySelector('[data-rungo]').title=t('猫咪赶车','Cat dash')
  launch.toggleAttribute('data-complete',seen()===4)
  if(seen()===4&&!home.hasAttribute('data-express')){
   home.setAttribute('data-express','')
   document.dispatchEvent(new CustomEvent('train:express'))
  }
 }
 function award(i,n){
  const before=seen()
  if(n>scores[i]){
   scores[i]=n
   try{localStorage.setItem(saveKey,JSON.stringify(scores))}catch{writable=false}
   refresh()
  }
  return before<4&&seen()===4
 }
 function stop(){
  version++
  if(active){active();active=null}
  dialog.removeAttribute('data-midway')
  dialog.querySelector('[data-cab-nav]')?.remove()
 }
 function styles(){
  const href=new URL('./hall.css',import.meta.url).href
  if(document.querySelector('link[href="'+href+'"]'))return
  const style=document.createElement('link')
  style.rel='stylesheet';style.href=href;document.head.append(style)
  return new Promise((resolve,reject)=>{
   style.onload=resolve
   style.onerror=()=>{style.remove();reject(new Error('Missing arcade styles'))}
  })
 }
 const scope={...host,scores,seen,award,storeOK:()=>writable,mount:fn=>active=fn}
 async function play(index=-1){
  if(arcade)return arcade(index)
  show(t('站台游戏厅','Platform arcade'),'<p role="status">'+t('正在点亮街机…','Powering up…')+'</p>')
  const id=version
  try{
   const [mod]=await Promise.all([import('./hall.mjs'),styles()])
   if(!dialog.open||id!==version)return
   arcade=mod.arcade(scope)
   arcade(index)
  }catch(e){
   if(!dialog.open||id!==version)return
   console.warn('Arcade not available',e)
   body.innerHTML='<button type="button" data-repower>'+t('重新载入游戏厅','Try loading again')+'</button><button type="button" data-rungo>'+t('玩猫咪赶车','Cat dash')+'</button>'
   body.firstElementChild.onclick=()=>play(index)
  }
 }
 function deepLink(){
  const key=location.hash.slice(1)
  if(key==='arcade'||keys.includes(key)){
   launch.focus({preventScroll:true})
   play(keys.indexOf(key))
  }
 }
 refresh()
 new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-midway]:is(button),[data-arcade-stop]')
  if(!button)return
  const key=button.dataset.arcadeStop
  play(key==='current'?city():keys.indexOf(key))
 })
 document.addEventListener('train:play',e=>{if(keys[e.detail])play(e.detail)})
 addEventListener('hashchange',deepLink)
 dialog.addEventListener('close',()=>{
  if(['arcade',...keys].includes(location.hash.slice(1))){
   const u=new URL(location.href);u.hash='';history.replaceState(history.state,'',u)
  }
 })
 queueMicrotask(deepLink)
 return {stop,scores}
}
