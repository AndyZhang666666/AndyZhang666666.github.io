// Keep language, colour and chapter when switching editions, including new tabs.
const $=s=>document.querySelector(s)
const root=document.documentElement, rail=root.dataset.cut==='arcade',archive=!!$('.work-page')
const switcher=$('.edition-tabs a')
function refresh(){
 const url=new URL(location.href)
 url.pathname=(archive?'/works/':'/')+(rail?'':'pixel.html')
 url.searchParams.set('lang',root.lang.startsWith('en')?'en':'zh')
 url.searchParams.set('palette',root.dataset.palette||'frost')
 if(!archive){
  const section=[...document.querySelectorAll('main>.section,main>#top')].filter(el=>el.getBoundingClientRect().top<innerHeight*.34).at(-1)
  const id=section?.id||'top'
  url.hash=id==='sketchbook'||id==='top'?'':id==='projects'?'poker-table':id
  const active=$('#selected [data-sheet][open]')
  if(id==='selected'&&active?.id)url.hash=active.id
 }else{
  const topic=$('#topicChoice')?.value
  if(topic&&topic!=='all')url.searchParams.set('topic',topic)
  else url.searchParams.delete('topic')
  const view=$('[data-mode][aria-pressed=true]')?.dataset.mode
  if(view)url.searchParams.set('view',view)
 }
 switcher.href=url.href
}
if(switcher){
 refresh()
 for(const k of ['pointerenter','focus','click','contextmenu','auxclick'])switcher.addEventListener(k,refresh)
}
// Update in-page links added by task search and the directory, too.
if(rail){
 function stay(a){
  const raw=a?.getAttribute('href')
  if(!raw||!raw.startsWith('/'))return
  const u=new URL(raw,location.origin)
  if(u.origin!==location.origin||!['/','/works/'].includes(u.pathname))return
  u.pathname+='pixel.html'
  a.href=u.href
 }
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href]')
  if(link&&!link.closest('.edition-tabs'))stay(link)
 },true)
}

// A fresh cross-edition jump should not scrub through 12 screens while
// the bilingual profile finishes laying out. Leave history and gestures alone.
const entered=location.hash.slice(1)
if(!archive && parent===window && ['about','selected','ai','work','awards','education','poker-table','uses','contact','jd','sketchbook'].includes(entered)
   && performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
 const controller=new AbortController()
 const clear=()=>{controller.abort();root.removeAttribute('data-landing')}
 const options={passive:true,signal:controller.signal}
 for(const input of ['pointerdown','wheel','touchstart','keydown','hashchange','pagehide'])addEventListener(input,clear,options)
 root.toggleAttribute('data-landing',true)
 const jump=()=>{
  if(controller.signal.aborted||location.hash.slice(1)!==entered)return
  document.getElementById(entered)?.scrollIntoView({block:'start',behavior:'instant'})
 }
 document.addEventListener('portfolio:ready',()=>{
  jump()
  document.fonts.ready.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{jump();clear()})))
 },{once:true,signal:controller.signal})
 addEventListener('load',jump,{once:true,signal:controller.signal})
 setTimeout(clear,1800)
}
import './compass.mjs'
