// Paper details sit next to the headings, so rerendering the bilingual content is safe.
const root=document.documentElement
const logo=document.querySelector('#nav .nav-logo svg')
if(logo){
 logo.setAttribute('viewBox','0 0 54 40')
 logo.innerHTML='<path fill="currentColor" fill-rule="evenodd" d="M18 1a17 17 0 1 1-.1 0zm0 3a10 14 0 1 0 .1 0z"/><path d="M17 24q9-6 17 6t14 4q-5 10-15 5t-9-9q-4-6-9-1z" fill="var(--red)"/><path d="M25 1h10l8 13 7-13h4L44 19v11h-7V19Z" fill="currentColor"/>'
}
const names={about:'Profile',selected:'Selected work',ai:'Perspectives',work:'Experience',education:'Studies',awards:'Honours',uses:'Process',jd:'Index'}
const deco='<svg viewBox="-15 -15 30 30" aria-hidden="true"><path stroke="currentColor" stroke-width=".9" fill="none" d="M0-14V14M-14 0H14M0-9A9 9 0 1 1-.1-9"/><circle r="2.5" fill="currentColor"/></svg>'
for(const [id,name] of Object.entries(names)){
 const head=document.querySelector('#'+id+' .section-head, #'+id+' .print-mast')
 if(!head)continue
 const slug=document.createElement('div')
 slug.className='chapter-imprint'
 slug.setAttribute('aria-hidden','true')
 slug.innerHTML='<i></i><strong>'+name+'</strong><span></span>'+deco
 head.parentNode.insertBefore(slug,head)
}
// A hanging audit mark over the margin, cut out of the same two inks as the cover.
const side=document.querySelector('#about .about-side')
if(side){
 const mark=document.createElement('div');mark.className='qy-press-seal'
 let d=''
 for(let j=0;j<=700;j++){
  const u=Math.PI*j/350,r=36+8*Math.sin(13*u)
  d+=(j?'L':'M')+(r*Math.cos(u)).toFixed(1)+' '+(r*Math.sin(u)).toFixed(1)
 }
 mark.innerHTML='<svg aria-hidden="true" viewBox="-50 -50 100 100" fill="none" stroke="currentColor" stroke-width=".8"><defs><path id="imprint-line" d="'+d+'Z"/></defs>'+Array.from({length:8},(_,i)=>'<use href="#imprint-line" transform="rotate('+i*2+')"/>').join('')+'<path stroke="none" fill="currentColor" d="M-16 0Q-1 -2 0 -22Q2 -2 16 0Q1 2 0 22Q-1 2-16 0"/></svg>'
 side.prepend(mark)
}
