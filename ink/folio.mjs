const root=document.documentElement
const plate=document.querySelector('.cover-plate')
const proof=[
 '<g transform="translate(9 7) rotate(-10 42 32)"><path d="M8 15h78v49H8z M8 15L6 5l77 -4 2 10z M8 24h78 M7 10l77 -4 M8 50h78 M50 25v25 M15 31h23m-23 6h30m-30 6h17 M15 56h33 M57 31h22m-22 6h16m-16 6h18"/><path fill="currentColor" d="M9 15l9-1 8 9h-9zm20 0 9-1 8 9h-9zm20 0 9-1 8 9h-9zm20 0 9-1 8 9h-9z"/><ellipse cx="60" cy="43" rx="19" ry="10" stroke="#ed5331" transform="rotate(-9 60 43)" stroke-width="2"/></g>',
 '<path d="M10 51h83l-2 4H12z M17 49a34 30 0 0 1 69 0 M23 47a29 26 0 0 1 57 0 M48 18v-4a5 5 0 1 1 7 0v4 M13 59h77 M22 63h57 M37 68h30"/><path d="M25 42Q30 30 41 28M16 25h-8m9-6-7-5m13 1-4-8m61 12 7-7m-2 13 10-3m-5 9 7 1" stroke-width="2"/><path d="M51 18v29M46 19q-17 10-14 28m24-28q17 10 14 28M39 47Q39 23 50 21m13 26Q63 23 52 21" opacity=".6"/>',
 '<g transform="rotate(12 50 38)"><path d="M10 18h76v42H10zM15 22h66v34H15z M18 32h9m-9 5h6m45 5h9m-9 5h9 M26 50h6m38-22h6"/><circle cx="49" cy="39" r="14"/><circle cx="49" cy="39" r="11"/><path d="m44 33 5 6 5-6m-9 7h8m-8 3h8m-4-5v9" stroke-width="2"/></g><g fill="#f9c951"><ellipse cx="77" cy="63" rx="15" ry="5"/><ellipse cx="77" cy="59" rx="15" ry="5"/><ellipse cx="77" cy="55" rx="15" ry="5"/></g>'
]
document.querySelectorAll('.fly-desk .paper-print').forEach((el,i)=>el.innerHTML='<svg aria-hidden="true" viewBox="0 0 104 80" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">'+proof[i]+'</svg>')
const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
let x=0,y=0,u=0,v=0,raf=0
function drift(){
 raf=0
 if(!fine.matches||root.dataset.motion==='reduce'||document.hidden||root.hasAttribute('data-review-hidden'))u=v=x=y=0
 x+=(u-x)*.122;y+=(v-y)*.122
 plate.style.setProperty('--dx',x.toFixed(2)+'px');plate.style.setProperty('--dy',y.toFixed(2)+'px')
 if(Math.abs(x-u)+Math.abs(y-v)>.08)raf=requestAnimationFrame(drift)
}
function go(a,b){u=a;v=b;if(!raf)raf=requestAnimationFrame(drift)}
plate.addEventListener('pointermove',e=>{
 if(!fine.matches)return
 const r=plate.getBoundingClientRect()
 go(((e.clientX-r.x)/r.width-.5)*22,((e.clientY-r.y)/r.height-.5)*19)
},{passive:true})
plate.addEventListener('pointerleave',()=>go(0,0))

// The folded swallow, name and city print share the same two inks.
plate.querySelector('.fold-flight').innerHTML='<svg viewBox="0 0 144 98"><path fill="#193358" d="m6 84 54-37 49-24 10 9 19-1-14 7-37 6-5 27-8-16-23 5z"/><path fill="#f4c353" d="m25 3 54 44-22 4z"/><path fill="#16367d" d="m6 84 68-32-17-1z"/><path fill="#dd3a21" d="m80 43 3 32 9-35z"/><path fill="#fffbeb" stroke="#241e2d" stroke-width=".78" d="m59 49 48-46-18 38 22-14-24 19-39 16 12-12-23-2z"/><path fill="#dd3a21" d="m110 27 10 2-28 12z"/><path fill="#15345c" d="m108 2-21 43-14 7z"/><path d="m73 52 10-20" stroke="#ccd0d8"/></svg>'
const switcher=plate.querySelector('.cover-lift')
const title=switcher.querySelector('span')
function showPrint(state){
 plate.toggleAttribute('data-print',state)
 switcher.setAttribute('aria-pressed',String(state))
 switcher.setAttribute('aria-label',state?'看人像 / Show portrait':'翻开四城画稿 / Reveal the travel print')
 plate.querySelector('.proof-desc').inert=!state
 title.dataset.zh=state?'看人像':'看画稿'
 title.dataset.en=state?'Portrait':'See the print'
 title.textContent=root.lang==='en'?title.dataset.en:title.dataset.zh
}
switcher.addEventListener('click',()=>showPrint(!plate.hasAttribute('data-print')))
plate.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&plate.hasAttribute('data-print')){
   showPrint(false);switcher.focus({preventScroll:true})
 }
})
plate.querySelector('.paper-to-rail').addEventListener('click',event=>{
 if(event.ctrlKey||event.metaKey)return
 const link=document.querySelector('.edition-tabs a')
 if(link){event.preventDefault();link.click()}
})

// The reverse side doubles as a small, keyboard-accessible catalogue.
// The stations are reading suggestions, not claims about a place of employment.
const key=plate.querySelector('.print-legend strong')
const passage=plate.querySelector('.print-entry')
const atlas=[
 ['布里斯托','Bristol','穿戴设备毕设','Motion study','thesis-wearable',7.8,64.8],
 ['伦敦','London','订单流毕设','Order flow','thesis-order-flow',23.6,53],
 ['北京','Beijing','下一屏','Next Six','print-next-screen',85,53.8],
 ['杭州','Hangzhou','套餐账本','Bundle Lab','print-bundles',64.1,75]
]
const localize=(n,zh,en)=>{n.dataset.zh=zh;n.dataset.en=en;n.textContent=root.lang==='en'?en:zh}
const pins=atlas.map(([cn,en,action,call,target,x,y],i)=>{
 const pin=document.createElement('button')
 pin.type='button';pin.style.setProperty('--east',x+'%');pin.style.setProperty('--north',y+'%')
 pin.style.setProperty('--beat',i*68+'ms')
 pin.setAttribute('aria-label',cn+' · '+action+' / '+en+' · '+call)
 pin.title=cn+' · '+en
 pin.innerHTML='<span>0'+(i+1)+'</span>'
 pin.addEventListener('click',()=>pinCity(i))
 pin.addEventListener('keydown',ev=>{
  const n=({ArrowRight:(i+1)%4, ArrowLeft:(i+3)%4, Home:0, End:3})[ev.key]
  if(n!==undefined){ev.preventDefault();pinCity(n);pins[n].focus({preventScroll:true})}
 })
 plate.querySelector('.city-pins').append(pin)
 return pin
})
function pinCity(i){
 const [cn,en,zhTitle,enTitle,id]=atlas[i]
 pins.forEach((p,n)=>p.setAttribute('aria-pressed',n===i?'true':'false'))
 localize(key,cn,en)
 localize(passage.firstElementChild,zhTitle,enTitle)
 passage.href='#'+id
 plate.dataset.landmark=i
}
passage.addEventListener('click',ev=>{
 if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey)return
 const id=passage.hash.slice(1)
 if(id.startsWith('print-')){
   const jump=document.querySelector('#selected [data-jump="'+id.slice(6)+'"]')
   const item=document.getElementById(id)
   if(!jump||!item)return
   ev.preventDefault()
   if(item.hidden){
    const dir=document.getElementById('showcaseDirection')
    dir.value='all';dir.dispatchEvent(new Event('change',{bubbles:true}))
   }
   jump.click()
   if(!item.open)item.querySelector('summary').click()
   requestAnimationFrame(()=>{item.querySelector('summary').focus({preventScroll:true});item.scrollIntoView({block:'start',behavior:'instant'})})
   return
 }
 const target=document.getElementById(id)
 if(target){
  target.tabIndex=-1
  target.focus({preventScroll:true})
 }
})
pinCity(0)
