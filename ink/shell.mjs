const root=document.documentElement
const home=document.querySelector('#top')
const nav=document.querySelector('#nav')
const logo=nav.querySelector('.nav-logo')
logo.innerHTML='<svg viewBox="0 0 58 38" width="42" height="30" aria-hidden="true"><path fill="currentColor" d="M0 3H25L16 34H7L13 11H0ZM29 3H54L45 34H36L42 11H29Z"/><path fill="var(--q-highlight,var(--accent))" d="M0 17H10L0 30ZM29 17H39L29 30Z"/></svg><span data-zh="张千羽" data-en="Andy Zhang">张千羽</span>'
const hue=document.createElement('button')
hue.className='q-hue'
hue.setAttribute('aria-controls','paletteSwitch')
hue.setAttribute('aria-expanded','false')
hue.setAttribute('aria-label','配色 / Theme')
nav.querySelector('#langToggle').before(hue)
const pal=document.querySelector('#paletteSwitch')
const closeHue=focus=>{
 root.removeAttribute('data-q-theme')
 hue.setAttribute('aria-expanded','false')
 if(focus)hue.focus({preventScroll:true})
}
hue.addEventListener('click',()=>{
 const enabled=root.toggleAttribute('data-q-theme')
 hue.setAttribute('aria-expanded',String(enabled))
 if(enabled)requestAnimationFrame(()=>pal.querySelector('.ps-btn.active')?.focus({preventScroll:true}))
})
document.addEventListener('click',e=>{
 if(!hue.contains(e.target)&&root.hasAttribute('data-q-theme'))closeHue(!!e.target.closest('.ps-btn'))
 if(!e.target.closest('#resumes'))document.querySelector('#resumes').open=false
})
const cv=document.querySelector('#resumes')
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(root.hasAttribute('data-q-theme'))closeHue(true)
  if(cv.open){cv.open=false;cv.querySelector('summary').focus({preventScroll:true})}
 }
})
document.addEventListener('focusin',e=>{if(!pal.contains(e.target)&&!hue.contains(e.target))closeHue(false)})
const jumpCV=()=>{if(location.hash==='#resumes'){cv.open=true;cv.scrollIntoView({behavior:'instant',block:'center'})}}
window.addEventListener('hashchange',jumpCV)
jumpCV()
const adjust=()=>{const scroll=scrollY>=home.offsetHeight*.76;if(root.hasAttribute('data-q-scrolled')!==scroll)root.toggleAttribute('data-q-scrolled',scroll)}
addEventListener('scroll',adjust,{passive:true})
adjust()
const observer=new IntersectionObserver(([entry])=>{home.toggleAttribute('data-still',!entry.isIntersecting)})
observer.observe(home)
if(root.lang==='en')logo.lastChild.textContent='Andy Zhang'
const text=(el,zh,en)=>{el.dataset.zh=zh;el.dataset.en=en;el.textContent=root.lang==='en'?en:zh}
for(const [section,zh,en] of [['about','关于','About'],['work','经历','Work'],['education','教育','Education'],['awards','奖项','Awards'],['contact','联系','Contact']]){
 const a=nav.querySelector('.nav-links a[href="#'+section+'"]')
 if(a)text(a,zh,en)
}
const all=nav.querySelector('.nav-links a[href="#selected"]')
if(all)text(all,'精选','Featured')
const lib=document.createElement('a')
lib.href='/works/#catalog'
text(lib,'作品库','Index')
all?.after(lib)
const aboutLink=nav.querySelector('.nav-links a[href="#about"]')
if(all&&aboutLink)aboutLink.after(all,lib)
// When the contact chapter is shorter than the viewport, it cannot reach
// the governor's top line. Select the final chapter at the end of the page.
const end=document.getElementById('contact')
if(end){
 const finish=new IntersectionObserver(([entry])=>nav.toggleAttribute('data-at-end',entry.isIntersecting),{rootMargin:'0px 0px -44% 0px'})
 finish.observe(end)
}
// Pair each résumé with a short, explicitly independent demonstration.
const highlights=[
 ['trust','用一段戏，复核模型评分','Check a model score against the script'],
 ['bundles','看一次套餐促销的盈亏','Test a bundle promotion'],
 ['next-screen','改一条推荐，观察下一屏','Change the next six recommendations']
]
cv.querySelector('.independent-example')?.remove()
cv.querySelectorAll('li').forEach((row,i)=>{
 const [id,cn,en]=highlights[i]
 const link=document.createElement('a')
 link.className='independent-example cv-demo'
 link.dataset.door=id; link.href='#print-'+id
 const role=document.createElement('small')
 role.dataset.zh='独立作品';role.dataset.en='Independent demo'
 role.textContent=root.lang==='en'?role.dataset.en:role.dataset.zh
 const name=document.createElement('span')
 name.dataset.zh=cn; name.dataset.en=en; name.textContent=root.lang==='en'?en:cn
 link.append(role,name,' ↘')
 link.addEventListener('click',()=>cv.open=false)
 row.append(link)
})
const go=document.querySelectorAll('[data-door]')
go.forEach(door=>door.addEventListener('click',ev=>{
 if(ev.defaultPrevented||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return
 const id=door.dataset.door,el=document.getElementById('print-'+id)
 if(!el)return
 ev.preventDefault()
 const dir=document.getElementById('showcaseDirection')
 if(el.hidden){dir.value='all';dir.dispatchEvent(new Event('change',{bubbles:true}))}
 const link=document.querySelector('[data-jump="'+id+'"]')
 link?.click()
 if(!el.open)el.querySelector('summary').click()
 requestAnimationFrame(()=>{el.querySelector('summary').focus({preventScroll:true});el.scrollIntoView({behavior:'instant',block:'start'})})
}))

// The native top layer keeps
// the CV picker reachable above each composition.
const paper=cv.querySelector('ul')
if(typeof paper.showPopover==='function'){
 const summary=cv.querySelector('summary')
 paper.setAttribute('popover','manual')
 let task=0
 function align(){
  task=0
  if(!cv.open||!paper.matches(':popover-open'))return
  const anchor=summary.getBoundingClientRect(),gutter=16
  const head=nav.getBoundingClientRect().bottom+10
  if(anchor.top>innerHeight||anchor.bottom<0){cv.open=false;return}
  const topRoom=anchor.top-head-6,bottomRoom=innerHeight-anchor.bottom-18
  const above=topRoom>=paper.scrollHeight+4||topRoom>=bottomRoom
  const avail=Math.max(130,above?topRoom:bottomRoom)
  paper.style.setProperty('--cv-height',avail+'px')
  const x=Math.max(gutter,Math.min(innerWidth-gutter-paper.offsetWidth,anchor.left))
  const y=above?anchor.top-6-paper.offsetHeight:anchor.bottom+6
  paper.style.setProperty('--cv-x',x+'px')
  paper.style.setProperty('--cv-y',Math.max(8,Math.min(y,innerHeight-10-paper.offsetHeight))+'px')
 }
 function relayout(){if(cv.open&&!task)task=requestAnimationFrame(align)}
 function openList(){
  if(!cv.open){if(paper.matches(':popover-open'))paper.hidePopover();return}
  if(!paper.matches(':popover-open'))paper.showPopover()
  align()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&root.dataset.motion!=='reduce')
    paper.animate([{opacity:.12,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:160,easing:'ease-out'})
 }
 cv.addEventListener('toggle',openList)
 if(cv.open)openList()
 document.addEventListener('focusin',event=>{if(cv.open&&!cv.contains(event.target))cv.open=false})
 window.addEventListener('scroll',relayout,{passive:true})
 window.addEventListener('resize',relayout)
 new MutationObserver(relayout).observe(root,{attributeFilter:['lang']})
 new ResizeObserver(relayout).observe(paper)
}
