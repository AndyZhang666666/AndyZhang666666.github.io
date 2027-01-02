import {route,say} from './scenery.mjs'
import {mark,cartridge,vignette} from './pixel-objects.mjs'
const root=document.documentElement
const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const tag=(cn,en,cls='')=>{
 const el=document.createElement('span');el.className=cls
 el.dataset.zh=cn;el.dataset.en=en;el.textContent=say([cn,en]);return el
}
function sign(selector,kind){
 const el=$(selector)
 if(!el||el.querySelector('.bit-sign'))return
 el.before(mark(kind))
 el.parentNode.classList.add('game-chapter')
}
function drawGameArtwork(){
 for(const [i,stop] of route.entries()){
  const item=$('[data-sheet="'+stop.id+'"]')
  if(!item||item.querySelector('.game-object'))continue
  const art=item.querySelector('.print-art')
  const title=item.querySelector('.print-folio')
  if(!art||!title)continue
  art.append(cartridge(i))
  title.append(tag(stop.name[0],stop.name[1],'cartridge-place'))
  item.style.setProperty('--city-ink',stop.tint)
 }
}
drawGameArtwork()
document.addEventListener('portfolio:ready',drawGameArtwork,{once:true})
if($('#top')){
 import('./tickets.mjs')
 const p=$('#about .about-side')
 if(p){
  const block=document.createElement('div')
  block.className='passport'
  block.innerHTML='<div class="photo-card"><img src="/ink/art/tailored-soft.webp" width="1122" height="1402" alt="张千羽 · Andy Zhang" loading="lazy"></div><div class="holder"><strong data-zh="张千羽" data-en="Andy Zhang">'+say(['张千羽','Andy Zhang'])+'</strong><b>ANDY ZHANG</b><div class="trip-codes">BRI　LDN　BJS　HGH</div></div>'
  p.prepend(block)
 }
 const scene=(id,kind)=>$(id)?.append(vignette(kind))
 ;[['#about .section-head h2','pass'],['#selectedTitle','play'],['#sketchbook>h2','bag'],['#ai .section-head h2','scope'],['#work .section-head h2','bag'],['#education .section-head h2','lab'],['#awards .section-head h2','gold'],['#uses .section-head h2','tools'],['#jd .section-head h2','search'],['#contact .contact-title','letter'],['#poker-table .pgroup-title','cards']].forEach(pair=>sign(...pair))
 scene('#ai .section-head','stars')
 scene('#education .section-head','lab')
 const aid=document.createElement('button')
 aid.className='ride-btn ticket-check'
 aid.type='button'
 aid.dataset.book=''
 aid.append(mark('pass'),tag('车票夹','Tickets'))
 aid.insertAdjacentHTML('beforeend','<small data-owned>0/4</small>')
 $('#selected .print-mast .print-catalog-link')?.before(aid)
 $$('#awardList a').forEach(el=>{el.append(mark('gold'))})
 const msg=document.createElement('div')
 msg.className='send-off'
 msg.innerHTML='<div class="stamp-banner"><button type="button" data-book class="ride-btn"><span data-zh="收藏沿途的风景" data-en="Keep the scenery">'+say(['收藏沿途的风景','Keep the scenery'])+'</span> <small data-owned>0/4</small> ↗</button><button type="button" data-rungo class="ride-btn"><span data-zh="再坐一趟" data-en="Play again">'+say(['再坐一趟','Play again'])+'</span> →</button></div>'
 msg.append(vignette('post'));$('#contactGrid')?.after(msg)
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.toggleAttribute('data-in-view',entry.isIntersecting)
 })
 $$('.section,#decision-studio').forEach(el=>observer.observe(el))
 const train=$('#work .section-head')
 function track(el){
  const run=document.createElement('div')
  run.className='line-ride';run.setAttribute('aria-hidden','true')
  run.innerHTML='<div><i></i><i></i><i></i></div>'
  el?.append(run)
 }
 track(train)
 const scenes=$('#ai .section-head')
 const sky=document.createElement('div')
 sky.className='rail-night';sky.setAttribute('aria-hidden','true')
 for(let i=0;i<35;i++){
  const dot=document.createElement('i')
  dot.style.cssText='left:'+((i*433)%100)+'%;top:'+((i*527)%90)+'%;animation-delay:-'+i*.17+'s'
  sky.append(dot)
 }
 scenes?.closest('#ai')?.prepend(sky)
 const jump=new URL(location.href).hash
 const triggers={'#tickets':'[data-book]','#cat-dash':'[data-rungo]','#journey':'[data-trip]'}
 if(triggers[jump])import('./tickets.mjs').then(()=>$('#top '+triggers[jump])?.click())
}else{
 sign('#selectedTitle','play')
 const h=$('#catalog .catalog-heading h2')
 if(h) h.before(mark('bag'))
}

// The original site hydrates honours on launch and on language change.
function awardBadges(){
 for(const el of $$('#awardList a'))if(!el.querySelector('.bit-sign'))el.append(mark('gold'))
}
if($('#awardList')){
 new MutationObserver(awardBadges).observe($('#awardList'),{childList:true})
 document.addEventListener('portfolio:ready',awardBadges,{once:true})
 awardBadges()
}

