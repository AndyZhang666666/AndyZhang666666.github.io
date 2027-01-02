// One shelf for both editions. The original work-directory owns filters,
// project state, deep links, history, screenshots and the full drawers.
import {cartridge} from './pixel-objects.mjs'
const root=document.querySelector('.work-page #catalog')
if (root) catalog(root)

function catalog(root){
 const $=s=>root.querySelector(s), list=$('#work-list')
 const all=[...list.querySelectorAll('.work-row')], select=$('#topicChoice')
 if(!all.length || !select)return
 const doc=document.documentElement, en=()=>doc.lang.startsWith('en')
 const t=(zh,english)=>en()?english:zh
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const reduce=()=>media.matches||doc.dataset.motion==='reduce'
 const pad=n=>String(n).padStart(2,'0')
 const heading=$('.catalog-heading'),tools=document.createElement('div')
 const label=(zh,english)=>'<span data-zh="'+zh+'" data-en="'+english+'">'+t(zh,english)+'</span>'
 const views=heading.querySelector('a')
 views.firstElementChild.dataset.en='Featured'
 if(en())views.firstElementChild.textContent='Featured'
 const shuffle='<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6"><g transform="rotate(-14 12 12)"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.1m7.9 0h.1M12 12h.1M8 16h.1m7.9 0h.1" stroke-linecap="round" stroke-width="3.2"/></g></svg>'
 tools.className='album-views'
 tools.innerHTML='<button class="album-random">'+shuffle+label('随机抽一件','Shuffle')+'</button><div role="group" aria-label="展示方式 / View"><button data-mode="gallery" aria-controls="work-list album">'+label('图','Art')+'</button><button data-mode="text" aria-controls="work-list album">'+label('字','List')+'</button></div>'
 heading.append(tools);tools.prepend(views)
 const box=document.createElement('div')
 box.id='album';box.setAttribute('role','region');box.setAttribute('aria-label','作品画报 / Project covers')
 box.innerHTML='<div class="album-desk"><div class="album-track"></div></div>'+
  '<div class="album-ruler"><button data-delta="-1" aria-label="前一件 / Previous">←</button><output></output><input type="range" min="1" value="1" aria-label="拖动翻阅 / Browse projects"><button data-delta="1" aria-label="后一件 / Next">→</button></div>'+
  '<div class="album-log"><div aria-live="polite" aria-atomic="true"><strong></strong><p></p></div><div class="album-actions"><a class="album-entry"></a><button class="album-open" aria-controls="work-list"></button></div></div>'
 list.before(box)
 const desk=$('.album-desk'),track=$('.album-track'),slider=$('.album-ruler input'),counter=$('.album-ruler output'),peek=$('.album-open'),entry=$('.album-entry')
 const random=$('.album-random')
 let rows,art,current,index=0,drag,skipClick=false,mode='gallery',topic,posterFront=null
 const cards=new Map(),steps=[...box.querySelectorAll('[data-delta]')],modes=[...tools.querySelectorAll('[data-mode]')]
 const name=row=>row.querySelector('.work-name [data-zh]').dataset[en()?'en':'zh']
 const openRow=()=>list.querySelector('.work-drawer[open]')?.closest('.work-row')
 const ring=n=>(n+rows.length)%rows.length
 const offset=n=>ring(n+Math.floor(rows.length/2))-Math.floor(rows.length/2)
 const arcade=doc.dataset.cut==='arcade'
 function card(row){
  if(cards.has(row))return cards.get(row)
  const button=document.createElement('button')
  button.className='album-cover';button.tabIndex=-1
  const title=row.querySelector('.work-name [data-zh]').dataset
  const n=arcade?['taste','eval','next-screen','bundle'].indexOf(row.dataset.projectId):-1
  const painting=n<0?artwork(row.dataset.projectId):['var(--cover)','var(--letter)','var(--register)','']
  button.style.setProperty('--paper',painting[0])
  button.style.setProperty('--ink',painting[1])
  button.style.setProperty('--spot',painting[2])
  button.dataset.cover=row.dataset.projectId
  button.innerHTML='<span class="album-print" aria-hidden="true">'+
    '<span class="album-imprint"><i></i><span>'+row.querySelector('.work-no').textContent+'</span><span>⁜</span></span>'+
    '<span class="album-type"></span>'+
    '<svg class="album-mark" viewBox="0 0 320 272" fill="currentColor" aria-hidden="true">'+painting[3]+'</svg>'+
    '<span class="album-credit"><span>'+title.en.replaceAll('&','&amp;')+'</span><i></i></span></span>'
  if(n>=0)button.querySelector('.album-mark').replaceWith(cartridge(n))
  cards.set(row,button)
  button.onclick=e=>{
   if(skipClick&&e.detail!==0)return
   const n=rows.indexOf(row)
   if(n===index)openDrawer()
   else choose(n,true)
  }
  return button
 }
 function changeLanguage(){
  for(const [row,button] of cards){
   const title=name(row)
   button.setAttribute('aria-label',title)
   const el=button.querySelector('.album-type')
   el.textContent=title
   // Latin characters take roughly half an ideograph in this heavy face.
   const size=[...title].reduce((n,c)=>n+(/[\u2e80-\uffff]/.test(c)?1:/[li\s·,]/.test(c)? .29:.60),0)
   const limit=arcade?79:87
   const typeWidth=size>(en()?6.4:9)?Math.min(arcade?8.35:9.8,1.75*limit/size):limit/size
   el.style.fontSize=Math.min(arcade?16.2:17.8,typeWidth)+'cqw'
  }
  caption()
 }
 function caption(){
  if(!current)return
  const title=name(current),active=current===openRow()
  const action=current.querySelector('.drawer-actions .work-entry')
  const target=entry
  if(action){
   target.hidden=false;target.href=action.href;target.rel='noopener';target.target=action.target||'_self'
   target.textContent=action.textContent.trim()
  }else target.hidden=true
  $('.album-log strong').textContent=title
  $('.album-log p').textContent=current.querySelector('.work-task').textContent.trim()
  peek.textContent=active?t('回到详情 ↓','Go to details ↓'):t('展开详情 ＋','Details +')
  counter.value=pad(index+1)+' / '+pad(rows.length)
  slider.value=index+1
  slider.setAttribute('aria-valuetext',title)
  for(const b of [...steps,random,slider])b.disabled=rows.length<2
 }
 function position(shift=0){
  // Space the prints in a shallow arc. Only neighbours are painted.
  const n=rows.length,limit=innerWidth<=620?2:3
  const centered=innerWidth>620&&n<=4&&n%2===0
  for(let j=0;j<n;j++){
   const b=art[j],d=offset(j-index),abs=Math.abs(d)
   b.tabIndex=d===0?0:-1
   b.setAttribute('aria-current',d===0?'true':'false')
   b.hidden=abs>limit+1
   b.classList.toggle('album-front',d===0)
   if(d===0)posterFront=b
   if(b.hidden)continue
   const displacement=d+shift
   const delta=Math.abs(displacement)
   const direction=Math.sign(displacement)
   const angle=Math.min(16,delta*5.9)*direction
   const scale=1-Math.min(.19,delta*.062)
   const lift=delta*4.1
   const x=(displacement+(centered? .435:0))*(innerWidth<=620?89:88)
   b.style.zIndex=String(16-Math.round(delta*2))
   b.style.transform='translate3d('+x+'%,'+lift+'%,0) rotate('+angle+'deg) scale('+scale+')'
   b.style.opacity=delta>limit?0:1
   b.style.pointerEvents=delta>limit?'none':''
   b.setAttribute('aria-hidden',delta>limit?'true':'false')
  }
 }
 function choose(next,focus=false,immediate=false){
  const old=current
  index=ring(next);current=rows[index]
  old?.removeAttribute('data-current-cover')
  current.dataset.currentCover=''
  if(immediate)box.classList.add('album-still')
  position()
  if(immediate){void track.offsetWidth;box.classList.remove('album-still')}
  caption()
  if(focus)posterFront.focus({preventScroll:true})
  if(old!==current&&!reduce()){
   $('.album-log').animate([{opacity:.73,translate:'0 6px'},{opacity:1,translate:'0'}],{duration:240,easing:'ease-out'})
  }
 }
 function setMode(next){
  mode=next
  root.dataset.album=mode
  box.hidden=mode!=='gallery'
  for(const b of modes)b.setAttribute('aria-pressed',String(mode===b.dataset.mode))
  if(!box.hidden)position()
 }
 function build(){
  topic=select.value
  rows=all.filter(row=>!row.hidden)
  if(!rows.length)return
  art=rows.map(card)
  track.replaceChildren(...art)
  const anchor=openRow()
  const pick=anchor||(rows.includes(current)?current:null)||rows.find(r=>r.dataset.projectId===(arcade?'taste':'eval'))||rows[0]
  slider.max=rows.length
  choose(rows.indexOf(pick),false,true)
  changeLanguage()
 }
 function openDrawer(){
  const summary=current.querySelector('summary')
  if(!summary.parentNode.open)summary.click()
  summary.focus({preventScroll:true})
  current.scrollIntoView({block:'start',behavior:reduce()?'instant':'smooth'})
 }
 function returnToCover(){
  if(box.hidden)return
  box.scrollIntoView({block:'center',behavior:reduce()?'instant':'smooth'})
  posterFront.focus({preventScroll:true})
 }
 function sync(){
  if(topic!==select.value||rows?.length!==all.filter(row=>!row.hidden).length)build()
  const a=openRow()
  if(a&&a!==current&&rows.includes(a))choose(rows.indexOf(a),false,true)
  caption()
 }
 // Native summary activation and popstate still run in the site's module.
 // Observe their final state, including changes made by find-in-page.
 new MutationObserver(sync).observe(list,{subtree:true,attributes:true,attributeFilter:['open','hidden']})
 new MutationObserver(changeLanguage).observe(doc,{attributes:true,attributeFilter:['lang','data-palette']})
 list.addEventListener('click',e=>{
  const summary=e.target.closest('summary,.close-drawer')
  if(!summary)return
  if(!box.hidden&&summary.closest('.work-drawer').open)requestAnimationFrame(()=>{if(!openRow())returnToCover()})
 },true)
 list.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!box.hidden&&!document.querySelector('#full-proof[open]'))requestAnimationFrame(()=>{if(!openRow())returnToCover()})
 })
 for(const b of modes)b.onclick=()=>{setMode(b.dataset.mode);if(mode==='gallery'){sync();box.scrollIntoView({block:'nearest',behavior:reduce()?'instant':'smooth'})}}
 function advance(n){choose(index+n)}
 for(const b of steps)b.onclick=()=>advance(Number(b.dataset.delta))
 slider.oninput=()=>choose(+slider.value-1)
 peek.onclick=openDrawer
 random.onclick=()=>{
  if(rows.length<2)return
  if(mode==='text')setMode('gallery')
  if(!reduce())random.firstElementChild.animate([{rotate:'0deg'},{rotate:'360deg'}],{duration:510,easing:'cubic-bezier(.21,.84,.29,1)'})
  advance(1+Math.floor(Math.random()*(rows.length-1)))
 }
 track.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  choose(({ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:rows.length-1})[e.key],true)
 })
 desk.addEventListener('dragstart',e=>e.preventDefault())
 desk.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||rows.length<2)return
  skipClick=false
  drag={id:e.pointerId,left:e.clientX,top:e.clientY,width:posterFront.offsetWidth,dx:0,moved:false}
 })
 desk.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  const dx=e.clientX-drag.left
  if(!drag.moved){
   if(Math.abs(dx)<7)return
   if(Math.abs(e.clientY-drag.top)>Math.abs(dx)){drag=null;return}
   desk.setPointerCapture(e.pointerId);box.classList.add('album-still');drag.moved=true
  }
  drag.dx=Math.max(-1,Math.min(1,dx/(drag.width*.86)))
  if(!reduce())position(drag.dx)
 })
 function stop(e){
  if(!drag||e.pointerId!==drag.id)return
  const {moved,dx}=drag;drag=null
  if(!moved)return
  skipClick=true
  box.classList.remove('album-still')
  choose(index-(e.type==='pointerup'&&Math.abs(dx)>.12?Math.sign(dx):0),true)
 }
 desk.addEventListener('pointerup',stop)
 desk.addEventListener('pointercancel',stop)
 desk.addEventListener('lostpointercapture',stop)
 desk.addEventListener('pointerleave',e=>{if(drag&&!drag.moved&&e.pointerType==='mouse')drag=null})
 let wheelTime=0
 desk.addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY)||rows.length<2)return
  e.preventDefault()
  const now=performance.now()
  if(Math.abs(e.deltaX)>4&&now-wheelTime>320){advance(Math.sign(e.deltaX));wheelTime=now}
 },{passive:false})
 window.addEventListener('resize',()=>{if(!box.hidden)position()},{passive:true})
 const initial=new URL(location.href).searchParams.get('view')
 build();setMode(initial==='text'?'text':'gallery')
}

// Small original printed jackets, built from the subject of each project.
// The first tap opens the real site's work drawer with its interface captures.
function artwork(id){
 const black='#181a1c',cream='#fff2ce',red='#ee422d',blue='#103398',s='var(--spot)',p='var(--paper)'
 const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const path=(d,c='currentColor',w)=>'<path d="'+d+'" '+(w?'fill="none" stroke="'+c+'" stroke-width="'+w+'"':'fill="'+c+'"')+'/>'
 const txt=(x,y,v,size,c='currentColor',f='Georgia')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-family="'+f+'" font-size="'+size+'" font-weight="bold" letter-spacing="-1.5">'+v+'</text>'
 const circle=(x,y,r,c='currentColor')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
 const block=(x,y,w,h,c='currentColor')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
 const rotate=(a,x,y,g)=>'<g transform="rotate('+a+' '+x+' '+y+')">'+g+'</g>'
 const star=many(20,i=>rotate(i*9,160,143,block(156,16,8,254,s)))
 const spade=path('M157 35C118 94 57 100 57 155A52 52 0 0 0 148 188Q145 228 112 242H200Q171 228 166 188A52 52 0 0 0 257 155C257 101 198 94 157 35Z')
 const lines=(n,x,y,dx,w=128,c='currentColor')=>many(n,i=>block(x,y+i*dx,w,2,c))
 const card=(y,c)=>block(72,y,175,203,c)+lines(11,94,y+49,11,128,black)+block(94,y+25,66,8,black)
 switch(id){
 case 'decision-lab':return [red,black,cream,
  path('M175 292V173L74 71M141 292V192L250 82',s,30)+path('M290 134V45H201ZM36 127V38H124Z',s)+
  path('M158 279V183L64 89M158 183L251 89',black,2)+circle(158,184,33)+txt(146,199,'?',46,s)]
 case 'taste':return [blue,cream,'#f4c521',
  many(7,i=>rotate(-5*i,254,238,block(81,50,164,181,i%2?blue:cream)))+
  rotate(-16,159,132,block(54,42,216,193,s)+circle(160,141,85,red)+txt(98,201,'字',133,black,'serif'))]
 case 'eval':return ['#f3ecde',black,red,
  rotate(-19,160,170,block(72,27,175,201,black))+rotate(12,160,170,block(72,27,175,201,'#a5b9e2'))+
  rotate(-5,160,170,block(70,24,179,214,black)+block(72,26,175,210,'#fffaf1')+txt(94,105,'2 / 5',69,black)+lines(8,91,126,11,132,black)+block(90,157,95,13,'#ffcf30')+lines(1,91,161,6,90,black))+
  path('M85 100C43 62 175 17 243 54C309 91 133 140 83 110C38 78 143 33 219 49M228 154L265 186L309 95',s,6)]
 case 'next-screen':return ['#23342e',cream,'#ffd246',
  rotate(-11,165,157,block(-8,33,336,210,'#151514')+many(6,i=>'<image href="/next-screen/art/0'+(i+1)+'.webp" x="'+(3+106*(i%3))+'" y="'+(53+87*Math.floor(i/3))+'" width="100" height="82" preserveAspectRatio="xMidYMid slice"/>')+many(2,j=>many(19,i=>block(17*i+3,40+190*j,9,6,cream))))+circle(252,205,49,s)+txt(220,216,'3/6',43,black)]
 case 'bundle':return ['#ffce28',black,red,
  rotate(10,156,148,block(68,17,197,235,black)+block(72,12,198,235,cream)+txt(93,62,'¥25.52',49)+lines(6,90,85,13,154)+many(43,i=>block(89+3.76*i,183,1+i%3,40)))+
  rotate(-11,127,136,block(7,105,190,79,s)+txt(21,163,'+0.01',66,cream))]
 case 'rag-lab':return ['#92c9fe',black,blue,
  many(5,i=>rotate(6*i-12,80,247,path('M54 243V52H130L146 72H262V243Z',i%2?cream:s)))+
  circle(132,130,65,black)+circle(132,130,53,cream)+lines(6,99,107,9,66,blue)+path('M184 173L256 243',black,15)]
 case 'first-flight':return ['#a62720',cream,'#f4c521',
  rotate(6,153,138,block(27,39,265,197,cream)+'<image href="/first-flight/art/hillside.jpg" x="38" y="50" width="243" height="168" preserveAspectRatio="xMidYMid slice"/>')+
  rotate(-9,114,135,block(12,95,209,78,s)+txt(25,157,'−20%',67,black))]
 case 'menu-search':return [blue,cream,'#ffbd29',circle(153,140,122)+circle(153,140,109,blue)+circle(153,140,106)+
  rotate(-21,145,129,txt(88,163,'دجاج',61,blue))+rotate(-11,170,145,block(82,191,260,34,s)+txt(92,216,'shawerma',28,black))]
 case 'agent-bench':return ['#ff9a70',black,blue,
  many(4,i=>path('M56 '+(62+i*51)+'H263',black,3)+many(5,j=>circle(56+j*52,62+i*51,9,j===i?s:black)))+
  circle(168,137,60,s)+path('M132 135L158 163L204 104',cream,13)]
 case 'renovation':return ['#c3b199','#352714',cream,many(16,i=>rotate(i*7,170,189,block(54,41,115,146,i%2?s:'#352714')))+block(52,188,215,12)+block(55,190,12,65)+block(230,190,14,65)]
 case 'suibianju':return ['#ffb6cf',black,'#7647dd',many(3,i=>rotate(i*120,153,148,circle(153,91,74,[cream,s,'#fd683d'][i])+circle(152,64,13,black)+path('M125 89Q150 117 179 89',black,5)))+circle(153,148,39,black)+txt(140,167,'?',52,cream)]
 case 'grounded':return [cream,'#ac3224','#598675',circle(153,136,112,s)+path('M162 28L143 239M47 83L278 108M102 238H199',black,7)+path('M72 86L31 170H109ZM253 107L215 192H294Z',cream)+circle(163,96,12,black)]
 case 'filing':return ['#173c35',cream,'#ffbc80',rotate(7,166,141,card(37,s))+rotate(-6,155,136,card(25,cream)+path('M102 120L167 63L204 114L238 103',red,6))]
 case 'commute':return ['#ffd451','#1e2f59','#ef5425',many(5,i=>path('M-10 '+(64+i*21)+'H104L197 '+(158+i*21)+'H344',i%2?s:blue,9))+path('M92 271V217L270 38',black,14)+circle(135,173,24,black)+circle(135,173,15,cream)]
 case 'growth':return ['#d6f3aa','#13319b','#ff5f28',rotate(-10,160,145,circle(106,137,93)+circle(219,137,93,s)+txt(49,179,'A',121,cream)+txt(189,179,'B',117,black))]
 case 'pricing':return ['#762c9b',cream,'#ffa831',many(14,i=>rotate(i*3,171,218,block(95,23,142,198,i%2?s:cream)))+txt(160,138,'¥',127,black)]
 case 'scene-revision':return ['#e8dbbe',black,red,rotate(5,160,145,card(31,black))+rotate(-3,174,143,card(24,cream)+block(94,105,134,10,s)+txt(91,201,'III → V',47,s))]
 case 'generation-quote':return ['#313fae','#ffcb35',cream,rotate(-11,136,183,block(42,87,238,162)+block(43,91,235,32,black)+many(5,i=>path('M'+(64+42*i)+' 91 h20 l-19 32 h-20 Z',cream))+txt(66,213,'01:25',73,black))]
 case 'fde':return ['#f9dbc1','#28193a','#f2582d',many(7,i=>rotate(i*51.43,158,146,circle(144,60,47,i%2?black:s)))+circle(158,146,72,cream)+circle(158,146,32,black)]
 case 'research-agent':return ['#243c62','#ffe8ac','#f09b4e',many(18,i=>block(29+i*15,75+42*Math.sin(i),9,90+21*Math.cos(i),i%2?s:cream)+block(33+i*15,55+42*Math.sin(i),1,130))]
 case 'content':return ['#a5c1f7',black,red,rotate(-8,116,161,block(23,73,265,162,cream)+path('M27 75L157 171L284 75M24 231L125 147M288 231L188 147',black,3)+circle(158,174,35,s)+txt(134,186,'@',43,cream))]
 case 'squid-lab':return ['#221e41',cream,'#e466a7',star+circle(161,133,74)+circle(161,136,56,black)+path('M161 96L123 165H202Z',s)]
 case 'poker-ev':return ['#ff642f',black,cream,rotate(-14,165,153,block(61,37,172,212,s)+spade)+rotate(11,160,164,block(103,34,160,207,cream)+txt(116,95,'A',62,red)+txt(129,210,'♥',119,red))]
 case 'bankroll':return ['#005853',cream,'#ffc72a',many(7,i=>block(62,198-i*23,196,27,i%2?black:s)+many(3,j=>block(79+68*j,198-i*23,21,23,cream)))+'<ellipse cx="160" cy="61" rx="98" ry="29" fill="currentColor"/><ellipse cx="160" cy="61" rx="75" ry="18" fill="'+black+'"/>']
 default:return ['#401923',cream,'#e34435',star+spade+txt(134,207,'?',102,black)]
 }
}
