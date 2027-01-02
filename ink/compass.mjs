// Keep the résumé and the live demo distinct. One anecdote, one route into the work.
const root=document.documentElement
const $=s=>document.querySelector(s)
function text(node,zh,en){
 if(!node)return
 node.dataset.zh=zh;node.dataset.en=en;node.textContent=root.lang==='en'?en:zh
}
function about(){
 const lead=$('#about .about-lead')
 if(!lead)return
 const paras=document.querySelectorAll('#about .about-body')
 text($('#about .section-sub'),'从座舱里的一句话，到编剧桌上的一页纸。','From a voice command in a car to a page on a writer’s desk.')
 text(lead,'「我有点困了。」车应该做什么？','“I’m getting sleepy.” What should the car do?')
 text(paras[0],'在理想做座舱产品时，我发现，车主想在车里午休一会儿，得先调座椅、拉遮阳帘、开空调。短短一句话，背后有五六个动作。','At Li Auto, I saw how a short nap in a parked car took five or six steps. The driver adjusted the seat, drew the shade and set the air conditioning.')
 text(paras[1],'同一句话，停好车和正在开车，能做的事完全不同。我参与设计小憩模式时，既要把这几步合起来，也要定下什么时候不能执行。','The very same phrase means something different on the road. While designing nap mode, I had to decide which steps belonged together and when they should stay off.')
 text(paras[2],'现在做创作 Agent，我也会问自己同一个问题。模型能一口气写完整部剧，但编剧往往在看过一集之后，才知道角色的口吻对不对。所以我把确认放在提案和样集，给作者留下改方向的机会。','I ask the same question when building creative agents. A model can draft a season at once. A writer may need to read a scene before knowing if a character sounds right. I put review points after the pitch and the sample episode, while changing course is still easy.')
 const facts=document.querySelectorAll('#aboutFacts > *')
 for(const fact of facts){
  const title=fact.querySelector('dt'),body=fact.querySelector('dd')
  if((body?.dataset.zh||body?.textContent||'').includes('每个人')){
   text(title,'工作习惯','Working habit')
   text(body,'把想法做成能试的原型，再看人怎么用。','Make a working prototype and watch people use it.')
  }
 }
}
if($('#aboutFacts')?.children.length)about()
document.addEventListener('portfolio:ready',about,{once:true})
const section=$('#selected')
if(section){
 const stack=section.querySelector('.print-stack')
 const choices=section.querySelector('.print-jumps')
 const nav=section.querySelector('.print-nav')
 function folded(){
   const active=stack.querySelector('.print-sheet[open]:not([hidden])')
   for(const trigger of choices.querySelectorAll('[data-jump]')){
    if(active?.dataset.sheet===trigger.dataset.jump)trigger.setAttribute('aria-current','true')
    else trigger.removeAttribute('aria-current')
   }
 }
 // In gallery mode each cover is the only entry needed. In detail mode the
 // switcher lets readers move to a sibling without losing the current values.
 if(stack&&choices&&nav){
  section.classList.add('desk-index')
  stack.addEventListener('toggle',folded,true)
  stack.addEventListener('click',e=>{
   const summary=e.target.closest('summary.print-cover')
   if(!summary||root.hasAttribute('data-presentation'))return
   if(!summary.parentElement.open){
    const h=section.getBoundingClientRect().height
    ;(h<innerHeight*1.24?section:summary).scrollIntoView({block:h<innerHeight*1.24?'start':'center',behavior:'instant'})
   }
  })
  section.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||e.defaultPrevented||root.hasAttribute('data-presentation')||document.querySelector('dialog[open]')||e.target.closest('select,textarea,input'))return
   const item=stack.querySelector('[data-sheet][open] summary.print-cover')
   if(item){e.preventDefault();item.click()}
  })
  folded()
 }
}

// Matching independent exercises are kept separate from the employment record.
const exercises={
 shanhai:['/studio/script/','剧本改稿','Script revision'],
 baidu:['/rag-lab/','可信 RAG','Source-grounded Q&A'],
 keeta:['/studio/menu/','双语菜单检索','Menu search'],
 trainpal:['/pricing-model-sim/','定价模拟','Pricing simulation'],
 google:['/first-flight/','首次投放','First campaign'],
 revolut:['/growth-experiment-lab/','增长实验','Growth experiments']
}
function career(){
 for(const row of document.querySelectorAll('#work .work-notes > div')){
   const link=exercises[row.id?.slice(5)]
   if(!link||row.querySelector('.related-study'))continue
   const a=document.createElement('a')
   a.className='related-study'
   a.href=link[0];a.target='_blank';a.rel='noopener'
   const context=document.createElement('small'),name=document.createElement('span')
   text(context,'独立作品','Independent demo')
   text(name,link[1],link[2])
   a.append(context,name,' ↗')
   row.querySelector('dt').append(a)
 }
}
const papers=[
 ['order-flow','伦敦','London','订单流与日内交易','Order flow & intraday trading'],
 ['wearable','布里斯托','Bristol','穿戴设备与姿态监测','Wearables & posture']
]
function studies(){
 document.querySelectorAll('#educationTimeline .timeline-item').forEach((row,i)=>{
   const record=papers[i]
   if(!record||row.querySelector('.study-portal'))return
   const [id,zh,en,title,trans]=record
   const link=document.createElement('a')
   link.className='study-portal study-'+id
   link.href='#thesis-'+id
   const image=document.createElement('i')
   image.setAttribute('aria-hidden','true')
   const tag=document.createElement('small'),heading=document.createElement('strong')
   text(tag,zh+' · 毕设',en+' · Thesis')
   text(heading,title,trans)
   const arrow=document.createElement('b')
   arrow.textContent='↘'
   link.append(image,tag,heading,arrow)
   row.append(link)
 })
}
if($('#work')){career();studies();document.addEventListener('portfolio:ready',()=>{career();studies()},{once:true})}

