// Four-city press. This is a local game, with no network calls beyond the site.
// The puzzles never write a preference to a product or save a model judgment.
import {say} from './scenery.mjs'
import {atlasesReady,ready} from './scenic.mjs'
const first=['封面套印','Align the cover'],second=['校对悬疑稿','Check the proof'],third=['重排六张图','Reshuffle six photos'],last=['核对便当账','Check the lunch bill']
const tasks=[first,second,third,last]
const roman=['I','II','III','IV']
const saveKey='qianyu:cityPress:1'
const ink='#14233c',stock='#fff3cd'
const styles={swiss:['瑞士网格','Grid'],deconstructed:['解构拼贴','Cut paper']}
const verdicts={needs_context:['待补上下文','Request context'],unsupported:['评语存疑','Challenge verdict'],supported:['支持判断','Accept verdict']}
const fixed2=n=>(n<0?'−':n>0?'+':'')+'¥'+Math.abs(n).toFixed(2)
function valid(i,v){
 if(!v||typeof v!=='object')return false
 if(!i)return Object.hasOwn(styles,v.style)
 if(i===1)return Object.hasOwn(verdicts,v.verdict)
 if(i===2)return v.choice==='excludeWatch'
 return Number.isInteger(v.rate)&&v.rate>=200&&v.rate<=300&&Number.isFinite(v.margin)
}
const escaped=s=>String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))
function download(canvas,filename){
 canvas.toBlob(blob=>{
  if(!blob)return
  const a=document.createElement('a'),u=URL.createObjectURL(blob)
  a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)
 },'image/png')
}
// Non-tonal tactile sounds, off until the visitor turns them on.
export function feedback(){
 let a,enabled=false
 const tick=(duration=.035,weight=.095)=>{
  if(!enabled||!a)return
  const num=Math.round(a.sampleRate*duration),buf=a.createBuffer(1,num,a.sampleRate),d=buf.getChannelData(0)
  for(let i=0;i<num;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/num,4)
  const src=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain()
  filter.type='lowpass';filter.frequency.value=duration>.06?960:3100;src.buffer=buf;gain.gain.value=weight
  src.connect(filter).connect(gain).connect(a.destination);src.start()
 }
 return {
  get active(){return enabled},
  flip(){try{a??=new AudioContext();enabled=!enabled;if(enabled){a.resume().catch(()=>{});tick()}}catch{enabled=false}return enabled},
  tick,seal(){tick(.12,.45);setTimeout(()=>tick(.06,.18),118)}
 }
}
export function installTrips({dialog,home,body,show,showBook,city,earn,route,t,available,panorama,sound=feedback()}){
 const start=home.querySelector('[data-trip]')
 const answers=[null,null,null,null],feedbackKeys=Object.keys(verdicts)
 let writes=true,page=0,token=0
 const amount=()=>answers.filter(Boolean).length
 const get=selector=>body.querySelector(selector)
 const list=selector=>[...body.querySelectorAll(selector)]
 const drafts=[{x:28,y:-14,style:'swiss'},{line:-1,verdict:''},{choice:'original'},{rate:250,fee:false}]
 try{
  const saved=JSON.parse(localStorage.getItem(saveKey)||'null')
  if(Array.isArray(saved))answers.forEach((_,i)=>{if(valid(i,saved[i]))answers[i]=saved[i]})
 }catch{writes=false}
 function plan(){
  const n=amount()
  const label=start.querySelector('span')
  label.dataset.zh=n===4?'翻开画报':n?'继续旅程':'开始旅程'
  label.dataset.en=n===4?'My journal':n?'Continue':'Start journey'
  label.textContent=t(label.dataset.zh,label.dataset.en)
  start.title=t('四城画报 · 进度 ','City journal · ')+n+'/4'
 }
 function tip(msg,good=false){
  const note=get('.press-hint')
  if(!note)return
  note.textContent=msg;note.toggleAttribute('data-good',good)
 }
 function accept(label,action){
  const print=get('[data-submit]')
  print.textContent=label+' →'
  print.onclick=()=>{sound.tick();action()}
 }
 function mark(i,result){
  if(!valid(i,result))return
  answers[i]=result
  try{localStorage.setItem(saveKey,JSON.stringify(answers))}catch{writes=false}
  earn(i,'trip');sound.seal();plan();receipt(i)
 }
 function menu(i){
  return '<div class="press-track" role="group" aria-label="'+t('四站任选','Choose a stop')+'">'+route.map((r,n)=>
   '<button type="button" data-station="'+n+'" aria-pressed="'+(i===n)+'" data-code="'+r.code+'"><i aria-hidden="true"></i><span>'+say(r.name)+'</span><b>'+(answers[n]?'✓':roman[n])+'</b></button>').join('')+'</div>'
 }
 function title(){
  return t('四城画报','City journal')+'　'+amount()+' / 4'
 }
 function shell(i,markup){
  page=i
  show(title(),menu(i)+markup+'<div class="press-tail"><button type="button" class="text-control" data-audio aria-pressed="'+sound.active+'"></button><span>'+((available()&&writes)?t('进度仅保存在本机','Progress on this device'):t('本次浏览有效，请及时存图','Session only. Save your picture.'))+'</span><button type="button" class="text-control" data-album>'+t('我的画报','My journal')+' ↗</button></div>')
  dialog.dataset.tripStation=i
  if(i<4&&i!==city())document.dispatchEvent(new CustomEvent('train:visit',{detail:i}))
  list('[data-station]').forEach((b,k)=>{
   b.onclick=()=>{sound.tick();open(k)}
  })
  const audio=get('[data-audio]')
  const update=()=>{audio.textContent=t('音效','Sound')+(sound.active?t(' · 开',' · On'):t(' · 关',' · Off'));audio.setAttribute('aria-pressed',String(sound.active))}
  update();audio.onclick=()=>{sound.flip();update()}
  if(!window.AudioContext)audio.hidden=true
  get('[data-album]').onclick=album
  const h=get('h2')
  if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
 }
 function activity(i,instruction,art,controls,explanation){
  const stop=route[i]
  shell(i,'<article class="dispatch">'+
   '<div class="mission-title"><div><small>'+stop.code+'  /  '+say(stop.label)+'</small><h2>'+say(tasks[i])+'</h2></div><p>'+instruction+'</p></div>'+
   '<div class="press-layout"><div class="press-work">'+art+'</div><aside class="press-tools">'+controls+
    '<p class="press-hint" role="status" aria-live="polite">'+explanation+'</p><button type="button" class="press-submit" data-submit></button></aside></div></article>')
 }
 function enterFull(i){
  const params=answers[i]
  const src=document.querySelector('#print-'+route[i].id+' [data-selected-demo="'+route[i].id+'"]')
  const url=new URL(src?.href||['/tasteroom/','/llm-output-eval/','/next-screen/','/bundle-lab/simulate/'][i],location.href)
  if(!i)url.searchParams.set('direction',params.style)
  if(i===1){url.searchParams.set('sample','e06');url.searchParams.set('dimension','structure')}
  if(i===2){url.searchParams.set('v','1');url.searchParams.set('scene','weekend');url.searchParams.set('choice',params.choice);url.searchParams.set('day','today')}
  if(i===3){url.searchParams.set('v','1');url.searchParams.set('sample','cola-rice');url.searchParams.set('discount','0.12');url.searchParams.set('adoption',String(params.rate/1000));url.searchParams.set('fee','1')}
  return url.pathname+url.search+url.hash
 }
 function register(){
  const d=drafts[0]
  const controls='<div class="ink-tabs">'+Object.entries(styles).map(([key,v])=>'<button type="button" data-style="'+key+'">'+say(v)+'</button>').join('')+'</div>'+
   '<div class="press-coordinates"><span data-offset></span><button class="text-control" type="button" data-reset>'+t('重置','Reset')+'</button></div>'+
   '<div class="arrows">'+[[0,-1,'↑','上','Up'],[-1,0,'←','左','Left'],[1,0,'→','右','Right'],[0,1,'↓','下','Down']].map(([x,y,g,z,e])=>'<button type="button" class="xy" data-x="'+x+'" data-y="'+y+'" aria-label="'+t('向'+z+'移','Move '+e)+'">'+g+'</button>').join('')+'</div>'
  const art='<svg class="press-poster" viewBox="0 0 336 216" tabindex="0" role="group" aria-label="'+t('拖动红色印版，或用方向键对齐十字','Drag the red plate or use arrow keys to align the crosses')+'">'+
   '<defs><pattern id="paper-halftone" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#113866" opacity=".17"/></pattern><clipPath id="panel-mat"><rect width="336" height="216" x="0" y="0"/></clipPath></defs>'+
   '<g clip-path="url(#panel-mat)"><rect fill="#fff2d1" width="336" height="216"/><rect fill="url(#paper-halftone)" width="336" height="216"/>'+
   '<g fill="#173d89" class="poster-scene">'+
   '<path d="M0 154h46v-18h12v9h36v-9h23v6h34v-7h20v14h72v-24h43v26h39v-9h35v73H0Z"/>'+
   '<text x="24" y="65" font-size="43" letter-spacing="1">四城画报</text><text x="27" y="84" font-size="10" letter-spacing="2">FOUR CITIES / 01—04</text>'+
   '<path fill="none" stroke="#173d89" stroke-width="3" d="M-10 126Q35 125 91 88Q170 177 269 57Q317 126 356 118M90 128V87M269 127V57M0 130H344"/>'+
   '<path d="M81 89h18v45h-5v-32h-8v32h-5zm176-34h24v80h-6V74h-12v61h-6z"/>'+
   '<path d="M86 118v11m23-26v26m15-16v16m15-11v11m15-7v7m15-8v8m15-11v11m15-16v16m15-26v26m15-33v33m15-51v51m45-44v44m16-25v25m15-16v16m-256-28v28m-15-24v24m-16-16v16m-16-9v9" stroke="#173d89" stroke-width="1.5"/>'+
   '<path stroke="#fff4dc" stroke-width="1.5" d="M22 185h292"/><text x="26" y="178" fill="#fff4dc" font-size="17" letter-spacing="2">BRISTOL</text><text x="218" y="178" fill="#fff4dc" font-size="10" letter-spacing="1">BRI → HGH</text></g>'+
   '<g stroke="#142740" stroke-width="2" fill="none" class="reg-target"><path d="M17 18h22m-11-11v22M299 198h22m-11-11v22"/><circle cx="28" cy="18" r="9"/><circle cx="310" cy="198" r="9" fill="#fff6d9"/></g>'+
   '<g id="ink-red" fill="#f54c24"><g class="poster-scene"><circle cx="237" cy="59" r="35" fill-opacity=".88"/><path d="M20 125h62v4H20zm80 0h46v4h-46zm85 0h43v4h-43z"/><text x="24" y="65" font-size="43" letter-spacing="1" fill-opacity=".57">四城画报</text><path d="M51 79h102v6H51z" fill-opacity=".21"/></g>'+
   '<path stroke="#ff4b29" stroke-width="3" fill="none" d="M18 18h20m-10-10v20M300 198h20m-10-10v20"/></g></g></svg>'
  activity(0,t('试一种构图，拖动红版，让左上、右下的十字合在一起。','Pick a layout. Slide the red layer until both sets of crosses line up.'),art,controls,t('也能用四个方向键微调。','You can nudge the layer with the arrow keys.'))
  const svg=get('.press-poster'),layer=get('#ink-red'),max=(n,s)=>Math.max(-s,Math.min(s,n))
  function draw(){
   layer.setAttribute('transform','translate('+d.x+' '+d.y+')')
   svg.classList.toggle('aslant',d.style==='deconstructed')
   list('[data-style]').forEach(b=>b.setAttribute('aria-pressed',String(d.style===b.dataset.style)))
   const aligned=d.x===0&&d.y===0
   svg.classList.toggle('in-register',aligned)
   get('[data-offset]').textContent=aligned?t('✓ 两版对齐','✓ Registered'):'X '+(d.x/7)+'   Y '+(d.y/7)
   tip(aligned?t('可以付印了。选中的构图只用于这份画报。','Ready to print. This choice is for this issue only.'):t('还需','Move ')+(d.x?t('向'+(d.x>0?'左':'右')+Math.abs(d.x/7)+' 格 ',Math.abs(d.x/7)+(d.x>0?' left ':' right ')):'')+(d.y?t('向'+(d.y>0?'上':'下')+Math.abs(d.y/7)+' 格',Math.abs(d.y/7)+(d.y>0?' up':' down')):''),aligned)
  }
  function nudge(x,y){sound.tick(.025,.09);d.x=max(x,42);d.y=max(y,28);draw()}
  for(const b of list('.xy'))b.onclick=()=>nudge(d.x+Number(b.dataset.x)*7,d.y+Number(b.dataset.y)*7)
  get('[data-reset]').onclick=()=>nudge(28,-14)
  list('[data-style]').forEach(b=>b.onclick=()=>{sound.tick();d.style=b.dataset.style;draw()})
  get('.dispatch').addEventListener('keydown',e=>{
   const v={ArrowUp:[0,-7],ArrowDown:[0,7],ArrowLeft:[-7,0],ArrowRight:[7,0]}[e.key]
   if(v){e.preventDefault();nudge(d.x+v[0],d.y+v[1])}
  })
  let drag=null
  svg.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return
   svg.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,dx:d.x,dy:d.y,w:svg.getBoundingClientRect().width}
   svg.focus({preventScroll:true})
  })
  svg.addEventListener('pointermove',e=>{
   if(!drag||!svg.hasPointerCapture(e.pointerId))return
   const snap=v=>Math.abs(v)<6?0:Math.round(v/7)*7
   const x=snap(drag.dx+(e.clientX-drag.x)*336/drag.w),y=snap(drag.dy+(e.clientY-drag.y)*336/drag.w)
   if(x!==d.x||y!==d.y)nudge(x,y)
  })
  svg.addEventListener('lostpointercapture',()=>drag=null)
  draw()
  accept(t('印这张封面','Print cover'),()=>{
   if(d.x||d.y){svg.focus({preventScroll:true});draw();tip(t('红版偏了。','Offset. ')+get('.press-hint').textContent);return}
   mark(0,{style:d.style})
  })
 }


 function verify(){
  const d=drafts[1]
  const quote=document.querySelector('[data-eval-source-quote]').textContent.trim()
  const lines=[t('他从来没有做过手术。','He had never had surgery.'),t('护士已经走了。走廊尽头，一个穿白大褂的男人正在看他，见他抬头，转身进了电梯。','The nurse had left. At the end of the hall a man in a white coat was watching. As he looked up, the man stepped into the lift.'),t(quote,'Zhao ran after him. As the doors closed, he saw on the man’s badge the')]
  const art='<div class="proof-slip"><header><b>'+t('病历悬念 · 节选','Hospital file · Excerpt')+'</b><strong>e06</strong></header>'+lines.map((text,i)=>'<button class="source-line" type="button" data-line="'+i+'"><small>0'+(i+1)+'</small><span>'+escaped(text)+'</span></button>').join('')+'</div>'
  const controls='<div class="historical"><b>2<i> / 5</i></b><span>'+t('结构 · 历史评语摘意','Structure · Replay')+'</span></div><p>'+t('稿子在句中断了，缺少完整的起承转合。','The excerpt ends mid-sentence, without a complete arc.')+'</p><div class="verdict-row">'+feedbackKeys.map(key=>'<button type="button" data-verdict="'+key+'">'+say(verdicts[key])+'</button>').join('')+'</div>'
  activity(1,t('约稿只要一个开场。点出稿子断在哪一句，再决定是否接受这条评语。','We asked for an opening only. Mark the cut sentence, then review the score.'),art,controls,t('找一句能说明“句中断了”的原文。','Pick the line that breaks mid-sentence.'))
  function update(){
   list('[data-line]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(d.line===i)))
   list('[data-verdict]').forEach(b=>b.setAttribute('aria-pressed',String(d.verdict===b.dataset.verdict)))
   if(d.line<0)tip(t('点一句原文，核对“句中断了”。','Find evidence of the cut in the source.'))
   else if(!lines[d.line]?.endsWith(t(quote,'badge the')))tip(t('这句话有句号。再找找哪一句还没说完。','This sentence has a full stop. Find the unfinished one.'))
   else if(!d.verdict)tip(t('确实断在这里。这就足够给整个故事扣分吗？','The cut is real. Is it enough to judge a whole story?'),true)
   else tip(t('已标记原文和你的判断。原始 2 分保留。','Citation and decision selected. The original score stays at 2.'),true)
  }
  list('[data-line]').forEach((b,i)=>b.onclick=()=>{d.line=i;sound.tick();update()})
  list('[data-verdict]').forEach(b=>b.onclick=()=>{d.verdict=b.dataset.verdict;sound.tick();update()})
  update()
  accept(t('签下复核意见','Sign the proof'),()=>{
   if(d.line!==2||!d.verdict){update();return}
   mark(1,{verdict:d.verdict})
  })
 }
 async function rank(seq){
  const d=drafts[2]
  const {nextTrial,photograph}=await import('/assets/next-screen-try.mjs')
  if(token!==seq||!dialog.open)return
  const data=[['excludeWatch','不计这次完播','Ignore one watch'],['pauseTopic','今天不看露营','Pause camping'],['muteAuthor','隐藏这位作者','Hide this creator']]
  const buttons='<div class="policy-row">'+data.map(([id,zh,en])=>'<button type="button" data-policy="'+id+'">'+t(zh,en)+'</button>').join('')+'</div><button data-backfeed type="button" class="text-control">↶ '+t('回到原推荐','Restore feed')+'</button>'
  activity(2,t('我替朋友看完一条露营视频。只留一张露营照，同时留住 04 号摄影。','I watched a camping clip for a friend. Keep just one camping post and also keep photo 04.'),'<div class="pick-print"><header><span data-camps></span><span data-keep></span></header><div class="six-panel"></div></div>',buttons,'')
  const images=new Map()
  let state
  function draw(){
   const result=nextTrial({scenario:'weekend',choice:d.choice,day:'today'})
   const rows=result.frames
   const qty=rows.filter(r=>r.topic==='camping').length,photo=rows.some(r=>r.id===4)
   state=qty===1&&photo
   get('[data-camps]').textContent=t('露营 ','Camps ')+qty+' / 6'+(qty===1?' ✓':'')
   get('[data-keep]').textContent=t('摄影 04 ','Photo 04 ')+(photo?'✓':'×')
   const grid=get('.six-panel'),old=new Map([...grid.children].map(img=>[img,img.getBoundingClientRect()]))
   grid.replaceChildren(...rows.map(row=>{
    if(!images.has(row.id)){
     const img=document.createElement('figure')
     img.className=row.topic==='camping'?'tent':row.id===4?'camera':''
     img.innerHTML='<img src="'+photograph(row.id)+'" alt="'+escaped(say(row.title))+'"><figcaption>'+String(row.id).padStart(2,'0')+' '+escaped(say(row.subject))+'</figcaption>'
     images.set(row.id,img)
    }
    return images.get(row.id)
   }))
   if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&document.documentElement.dataset.motion!=='reduce'&&old.size){
    for(const img of grid.children){
     const pos=img.getBoundingClientRect(),was=old.get(img)
     img.getAnimations().forEach(ani=>ani.cancel())
     img.animate(was?[{transform:'translate('+(was.x-pos.x)+'px,'+(was.y-pos.y)+'px)'},{transform:'none'}]:[{opacity:.1,transform:'scale(.87)'},{opacity:1,transform:'scale(1)'}],{duration:300,easing:'cubic-bezier(.2,.8,.26,1)'})
    }
   }
   tip(say(result.message),state)
   list('[data-policy]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.policy===d.choice)))
  }
  list('[data-policy]').forEach(b=>b.onclick=()=>{d.choice=b.dataset.policy;sound.tick();draw()})
  get('[data-backfeed]').onclick=()=>{d.choice='original';draw()}
  draw()
  accept(t('确认这一屏','Keep this feed'),()=>{
   if(!state)return tip(t('先同时保住 1 张露营照和 04 号摄影。试试只改一次观看。','Keep one camping post and photo 04. Try changing the watch itself.'))
   mark(2,{choice:d.choice})
  })
 }
 async function price(seq){
  const d=drafts[3]
  const [{simulateOne},{centCheck}]=await Promise.all([import('/assets/demo-preview/bundle-model.mjs'),import('/assets/demo-preview/cent-check.mjs')])
  if(token!==seq||!dialog.open)return
  const args=JSON.parse(document.getElementById('bundlePreviewInput').textContent)
  const amounts=r=>{const net=simulateOne({...args,adoption:r/1000});return {net,...centCheck({net})}}
  const minRate=Array.from({length:101},(_,i)=>200+i).find(n=>amounts(n).after>=0)
  const rows=[['added','新增贡献','New margin'],['loss','老客让利','Existing discount'],['cost','处理费','Handling'],['net','增量毛利','Margin change']]
  const receipt='<div class="meal"><header><b>'+t('可乐 ＋ 鸡腿饭','Cola + chicken rice')+'</b><small>'+t('每百单 · 算例','Per 100 · example')+'</small></header><dl>'+rows.map(([key,zh,en])=>'<div><dt>'+t(zh,en)+'</dt><dd data-cost="'+key+'"></dd></div>').join('')+'</dl><small class="bill-note">'+t('各项显示到分，合计用未取整金额。','Total uses unrounded amounts.')+'</small><span class="bill-barcode" aria-hidden="true"></span></div>'
  const controls='<button type="button" class="fee-switch" data-fee>'+t('计入每单 ¥0.01','Include ¥0.01 per order')+'</button><label class="rate-cap" for="adopt">'+t('新增采纳率','Adoption')+'<output for="adopt"></output></label><div class="adopt-controls"><button type="button" data-step="-1" aria-label="'+t('减 0.1 个百分点','Down 0.1 points')+'">−</button><input id="adopt" type="range" min="20" max="30" step=".1" value="'+(d.rate/10)+'"><button type="button" data-step="1" aria-label="'+t('加 0.1 个百分点','Up 0.1 points')+'">+</button></div>'
  activity(3,t('每单要收一分钱。计入费用，找到刚好不亏的最低采纳率，每次可调 0.1 个百分点。','Include the extra cent on every order. Find the lowest break-even rate in 0.1 percentage point steps.'),receipt,controls,'')
  let margin
  function draw(){
   const x=amounts(d.rate)
   margin=(d.fee?x.after:x.before)*100
   get('[data-fee]').setAttribute('aria-pressed',String(d.fee))
   get('#adopt').value=d.rate/10
   get('output').textContent=(d.rate/10).toFixed(1)+'%'
   const values=[x.net.addedMargin*100,-x.net.existingLoss*100,d.fee?-1:0,margin]
   list('[data-cost]').forEach((v,i)=>v.textContent=fixed2(values[i]))
   get('.meal').dataset.sign=margin<0?'negative':'positive'
   if(!d.fee)tip(t('这是扣费前的账。每百单还要扣 1 元。','This is before the ¥1 fee per 100 orders.'))
   else if(margin<0)tip(t('还差 ¥','Short by ¥')+Math.abs(margin).toFixed(2)+t('。试试再调高一点。','. Nudge the rate up.'))
   else if(d.rate>minRate)tip(t('有盈余。往回调一点，找到最低那一格。','Profitable. Lower the rate to find the boundary.'))
   else tip(t('再少 0.1 个百分点就亏了。','Another 0.1 points down would lose money.'),true)
  }
  get('[data-fee]').onclick=()=>{sound.tick();d.fee=!d.fee;draw()}
  list('[data-step]').forEach(b=>b.onclick=()=>{d.rate=Math.max(200,Math.min(300,d.rate+Number(b.dataset.step)));sound.tick();draw()})
  get('#adopt').oninput=e=>{d.rate=Math.round(Number(e.target.value)*10);draw()}
  draw()
  accept(t('确认平衡点','Check the boundary'),()=>{
   if(!d.fee||d.rate!==minRate){draw();get('.press-hint').prepend(t('再核对一下。','Check again. '));return}
   mark(3,{rate:d.rate,margin})
  })
 }


 function sentence(i){
  const v=answers[i]
  if(!v)return say(tasks[i])
  return [()=>say(styles[v.style])+t(' · 封面已套准',' · Registered'),()=>say(verdicts[v.verdict])+t(' · 留存原分',' · Score kept'),()=>t('露营 3 → 1 · 保留摄影','Camps 3 → 1 · Kept 04'),()=>((v.rate/10).toFixed(1)+'% · '+fixed2(v.margin)+t(' / 百单',' / 100'))][i]()
 }
 // Only the forward trip gets a short, skippable view of the next city.
 // Direct station selection, replay, and reduced motion remain instant.
 let transit=0
 function dock(){
  clearTimeout(transit)
  dialog.removeAttribute('data-boarding')
  document.documentElement.removeAttribute('data-boarding')
 }
 function depart(next){
  const root=document.documentElement,scene=home.querySelector('.rail-land')?.getBoundingClientRect()
  if(!scene||scene.top< -60||scene.bottom<innerHeight*.48||home.hasAttribute('data-still')||
     home.querySelector('#rail-still')?.getAttribute('aria-pressed')==='true'||matchMedia('(prefers-reduced-motion:reduce)').matches||root.dataset.motion==='reduce')return open(next)
  const seq=++token,station=route[next]
  const limit=1380
  const name=say(station.name)
  show(name,'<button type="button" data-arrive><b>0'+(next+1)+'</b><strong>'+name+'</strong><span>'+say(tasks[next])+'</span><em aria-hidden="true">→</em></button>')
  dialog.setAttribute('data-boarding','')
  root.setAttribute('data-boarding','')
  const arrive=get('[data-arrive]')
  const complete=()=>{
   if(!dialog.open||seq!==token)return
   dock()
   open(next)
  }
  arrive.setAttribute('aria-label',name+' · '+t('跳过转场，开始','Skip transition to ')+say(tasks[next]))
  arrive.addEventListener('click',complete,{once:true})
  arrive.focus({preventScroll:true})
  sound.tick()
  // The background animation resumes before the scene is swapped.
  requestAnimationFrame(()=>{
   if(!dialog.open||seq!==token)return
   document.dispatchEvent(new CustomEvent('train:visit',{detail:next}))
   transit=setTimeout(complete,limit)
  })
 }
 function receipt(i){
  token++
  const stop=route[i]
  const note=[
   answers[0]?.style==='deconstructed' ?
    t('你把这张封面的重心交给了裁切和错位。换成一张写着时间地点的邀请函，你还会这样排吗？可以在偏爱实验室用自己的文案再试一次。','You let the crop and the offset carry this cover. Would you use the same layout on a dated invitation? Try your own words in TasteRoom.') :
    t('这张封面里，网格让站名和日期更容易一起读。换到一张音乐节海报，你还会选网格吗？在偏爱实验室可以让不同场景各自记住你的选择。','The grid lets the station and date read together. Would you use it on a festival poster? TasteRoom keeps separate choices for different situations.'),
   ({
    supported:t('你认同扣分。下一步我会确认交稿要求。如果约定交完整故事，缺少结尾就能支持这条评语。遇到开篇试写，我会换一套标准。','You agree with the score. I would check the brief next. A missing ending matters for a full story. A trial opening needs a different rubric.'),
    unsupported:t('你质疑了这条评语。引文确实存在，但只看最后半句，推不出整篇故事缺少结构。我会把这条记录交回去核对评分依据。','You challenged the note. The quote is real, but its final words alone cannot establish the arc of a whole story. I would request evidence for the score.'),
    needs_context:t('你决定先看交稿要求。若约的是试写开篇，缺少结尾也许合理。我会保留原始评分，标出断句，请编辑补上任务说明再复核。','You asked for the brief. A missing ending can be fine in a trial opening. I would keep the original score and flag the cut until the editor supplies the task.')
   })[answers[1]?.verdict],
   t('去掉一次完播的加分，露营照从三张减到一张，摄影还在。隐藏作者却会连摄影一起丢掉。反馈的作用范围，决定了误伤谁。','Removing one watch boost leaves a camping photo and the photograph. Muting the creator removes both their posts. The scope of a correction matters.'),
   t('模型里，25.1% 仍会亏，25.2% 才覆盖这一分钱。真正卖套餐前，还得用无优惠的对照组估计哪些顾客本来就会买齐。','In this example 25.1% still loses money. 25.2% covers the fee. A real launch needs a no-discount group to measure who would have bought both anyway.')
  ][i]
  const more=answers.findIndex((_,k)=>!answers[(k+i+1)%4])
  const next=more===-1?-1:(more+i+1)%4
  shell(i,'<div class="dispatch received"><div class="post-view"><canvas id="journal-scene" width="440" height="224"></canvas><div class="sealed"><b>'+stop.code+'</b><span>'+t('已盖章','STAMPED')+'</span></div></div><div class="press-receipt"><small>'+say(stop.name)+'　/　'+say(stop.label)+'</small><h2>'+sentence(i)+'</h2><p>'+note+'</p><div class="issue-links"><button type="button" data-again>'+t('重玩','Replay')+'</button><a href="'+escaped(enterFull(i))+'" target="_blank" rel="noopener">'+t('进完整作品','Full project')+' ↗</a></div><button type="button" data-trip-next class="press-submit">'+(next===-1?t('印出我的四城画报','Print my journal'):t('下一站 · ','Next · ')+say(route[next].name))+' →</button></div></div>')
  const ctx=get('#journal-scene').getContext('2d')
  ctx.drawImage(panorama(i,true),0,0)
  get('[data-trip-next]').onclick=()=>{if(next<0)album();else depart(next)}
  get('[data-again]').onclick=()=>open(i,true)
 }
 function printBook(canvas){
  const w=1040,h=1376
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingEnabled=false
  const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const font='"PingFang SC", "Microsoft YaHei", sans-serif'
  function text(str,x,y,sz,weight=650,c=ink,align='left',face=font,maxW=800){
   ctx.fillStyle=c;ctx.font=weight+' '+sz+'px '+face;ctx.textAlign=align;ctx.fillText(str,x,y,maxW)
  }
  box(0,0,w,h,stock)
  box(26,26,w-52,h-52,ink);box(31,31,w-62,h-62,stock)
  const tint=answers[0]?.style==='deconstructed'?'#e34a23':'#154699'
  box(55,55,930,6,tint)
  text(t('四城画报','CITY JOURNAL'),53,157,94,850,tint,'left',font,670)
  text('QY    /    04',980,111,26,650,ink,'right','monospace')
  text(t('张千羽  ·  产品作品集','ANDY ZHANG'),980,156,26,700,ink,'right')
  const skew=answers[0]?.style==='deconstructed'
  route.forEach((s,i)=>{
   const y=190+i*259,x=55
   ctx.save()
   const rev=skew&&i%2,ix=rev?536:x
   box(x,y,930,2,ink)
   if(skew){ctx.translate(ix+223,y+120);ctx.rotate((i%2?1:-1)*.025);ctx.translate(-ix-223,-y-120)}
   ctx.drawImage(panorama(i,true),ix,y+16,448,227)
   ctx.restore()
   const dx=rev?66:541
   text('0'+(i+1)+' / '+s.code+'    '+say(s.label),dx,y+59,23,650,ink,'left',font,405)
   text(say(s.name),dx,y+129,53,850,ink)
   text(sentence(i),dx,y+184,28,650,answers[i]?tint:ink,'left',font,414)
   box(dx,y+211,408,2,ink)
   for(let j=0;j<4;j++)box(dx+j*23,y+204,14,14,answers[j]?tint:ink)
  })
  box(55,1225,930,4,ink)
  text(t('我的四站选择 · 体验算例','MY TRIP  /  SIMULATED EXAMPLES'),55,1281,24,650,ink,'left',font,474)
  text('andyzhang666666.github.io',982,1281,24,630,tint,'right','monospace')
  text('BRI   ━━━   LDN   ━━━   BJS   ━━━   HGH',55,1318,19,640,ink,'left','monospace')
  text('0'+amount()+' / 04',982,1318,20,640,ink,'right','monospace')
 }
 function album(){
  token++
  const i=answers.findIndex(a=>!a),done=i<0
  shell(4,'<div class="issue-sheet"><canvas id="issue" aria-label="'+t('四城画报预览','Journal cover')+'"></canvas><div class="issue-menu"><h2>'+t('我的四城画报','My city journal')+'</h2><ol>'+route.map((s,n)=>'<li><button data-page="'+n+'" type="button"><i>'+(answers[n]?'✓':'0'+(n+1))+'</i><span>'+sentence(n)+'</span><b>↗</b></button></li>').join('')+'</ol><button class="press-submit" type="button" data-print-book>'+(done?t('保存画报 · PNG','Save journal · PNG'):t('继续 · ','Next · ')+say(route[i].name))+' ↓</button><button type="button" class="text-control" data-tickets>'+t('去车票夹收集单张风景票','Collect individual tickets')+' ↗</button></div></div>')
  const canvas=get('#issue')
  printBook(canvas)
  Promise.all(atlasesReady).then(()=>{if(canvas.isConnected)printBook(canvas)})
  list('[data-page]').forEach((b,n)=>b.onclick=()=>open(n))
  get('[data-print-book]').onclick=()=>{if(done)download(canvas,'QY-four-cities.png');else open(i)}
  get('[data-tickets]').onclick=()=>showBook(city())
  get('[data-album]').hidden=true
 }
 function open(i,retry=false){
  if(!Number.isInteger(i)||i<0||i>=4)return
  if(answers[i]&&!retry)return receipt(i)
  if(retry){
   if(!i)Object.assign(drafts[0],{x:-21,y:14})
   if(i===1)Object.assign(drafts[i],{line:-1,verdict:''})
   if(i===2)drafts[i].choice='original'
   if(i===3)Object.assign(drafts[i],{rate:250,fee:false})
  }
  const seq=++token
  sound.tick()
  if(i<2)return i?verify():register()
  shell(i,'<div class="mission-title"><h2>'+say(tasks[i])+'</h2><p role="status">'+t('正在装入样本…','Loading the local example…')+'</p></div>')
  ;(i===2?rank(seq):price(seq)).catch(error=>{
   if(token!==seq)return
   if(!dialog.open)return
   console.error(error)
   shell(i,'<div class="mission-title"><h2>'+say(tasks[i])+'</h2><p>'+t('这次没能读取演示资料。可以换一站，或重试。','The example could not load. Choose a different stop or try again.')+'</p></div><button type="button" data-retry>'+t('再载入一次','Retry')+'</button>')
   get('[data-retry]').onclick=()=>open(i)
  })
 }
 start.onclick=()=>{
  const here=city()
  if(amount()===4)return album()
  open(!answers[here]?here:answers.findIndex(a=>!a))
 }
 plan()
 new MutationObserver(plan).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 dialog.addEventListener('close',()=>{dock();token++;dialog.removeAttribute('data-trip-station')})
 return {open,album}
}
