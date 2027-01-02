import {ink,milk,gold,red,reef,pen,layer,star,railcar} from './pixels.mjs'
import {route,say} from '../scenery.mjs'
import {lensScene} from './scenes.mjs'
const {sin,cos,round}=Math
export function fairground(p,t){
 const {b,l,o,glint,light,ctx}=p
 const grad=ctx.createLinearGradient(0,0,0,160)
 grad.addColorStop(0,'#111542');grad.addColorStop(.29,'#464393');grad.addColorStop(.6,'#ff9376');grad.addColorStop(1,'#2b2351')
 b(0,0,480,270,grad)
 o(399,35,18,18,'#fff5c9');o(406,29,17,17,'#35317a')
 for(let j=0;j<55;j++){
  const y=4+j*17%65,x=j*41%480
  if(cos(j+t*1.42)>.8)glint(x,y,1+j%2)
  else b(x,y,1,1,milk)
 }
 for(let n=0;n<30;n++){
  const x=n*17,y=54+n*139%58
  b(x,y,17,149-y,'#28254f')
  for(let i=0;i<2;i++)for(let j=0;j<7;j++)b(x+3+6*i,y+4+j*6,3,2,(i+j*n)%3===0?'#d48d68':'#564270')
 }
 for(const [x,y,r] of [[33,80,42],[449,80,33]]){
  l(x,y,x-20,140,ink,4);l(x,y,x+20,140,ink,4)
  for(let i=0;i<16;i++){
   const a=PI2*i/16+t*.04,xx=x+sin(a)*r,yy=y-cos(a)*r,nn=a+PI2/16
   l(x,y,xx,yy,'#aa93ae')
   l(xx,yy,x+sin(nn)*r,y-cos(nn)*r,milk)
   b(xx-3,yy-2,7,6,ink);b(xx-2,yy-1,5,3,i%3?'#ff5373':'#ffdc4a')
  }
  o(x,y,4,4,milk)
 }
 b(0,140,480,55,'#171b3c')
 for(let n=0;n<3;n++){
  const a=n*160
  for(let j=0;j<161;j++){
   const x=a+j,y=3+sin(PI2*j/320)*14
   b(x,y,1,2,ink)
   if(j%12===0){
    b(x,y,1,6,ink);o(x,y+6,3,3,ink)
    const k=[gold,'#ff967f',reef,milk][(n+j/12)%4]
    if(sin(t*3+n+j*.2)>.1)light(x,y+7,11,k)
    o(x,y+6,2,2,k);b(x-1,y+5,2,1,milk)
   }
  }
 }
 b(0,195,480,75,'#2d2858')
 for(const y of [195,201,210,224,244,269]){b(0,y,480,2,'#171a39');b(0,y+2,480,1,'#655189')}
 for(let x=-300;x<880;x+=44)l(x,271,240+(x-240)*.45,195,'#101433',2)
 for(let j=0;j<100;j++){
  const x=j*17%480
  b(x,198+(j*43)%72,3+j%31,1,j%3===0?'#ffb39d40':'#75f4db3d')
 }
}
const PI2=Math.PI*2

// A physical photo print. Repaint the identical moment at exactly the same
// pixel scale, then add the paper border and caption outside the exposure.
function text(p,msg,x,y,sz,color=ink,align='left',max=1180,mono=false){
 const ctx=p.ctx
 ctx.fillStyle=color;ctx.textAlign=align
 ctx.font='750 '+sz+'px '+(mono?'Menlo, ':'')+'"PingFang SC", sans-serif'
 ctx.fillText(msg,x,y,max)
}
export function printPhoto(sky,state,t){
 const cv=layer(1200,820),p=pen(cv.getContext('2d'))
 const lens=layer();lensScene(pen(lens.getContext('2d')),sky,state.x,state.shutter)
 p.b(0,0,1200,820,'#fff2cd');p.frame(54,48,1092,552,ink,milk,4)
 p.ctx.drawImage(lens,60,54,1080,540)
 text(p,t('北京 · 车窗里的猫','Beijing · The window seat'),55,689,49,ink,'left',820)
 text(p,t('张千羽的四城列车','Andy Zhang · Four cities'),58,757,29,ink,'left',670)
 text(p,'BJS    /    03',1144,755,27,ink,'right',366,true)
 for(let j=0;j<3;j++)star(p,975+j*62,668,3.1,j<state.stars)
 p.b(59,617,1082,3,ink);p.b(0,805,1200,15,red)
 return cv
}
export function goldPoster(panorama,scores,t,withTrains=true){
 const cv=layer(1040,1360),p=pen(cv.getContext('2d'))
 const {b,ctx}=p
 b(0,0,1040,1360,ink);b(26,26,988,1308,'#fff1c6');b(38,38,964,1284,ink)
 text(p,scores.every(Boolean)?t('四城 · 金色专列','The golden express'):t('我的街机进度','My arcade pass'),76,145,71,gold,'left',860)
 text(p,t('张千羽    站台游戏厅','ANDY ZHANG    PLATFORM ARCADE'),78,202,26,milk,'left',610)
 text(p,'BRI → HGH',963,202,30,milk,'right',290,true)
 const names=[['风中投递','Air mail'],['雾都调度','Signal box'],['车窗里的猫','Window seat'],['末班便当','Last bento']]
 route.forEach((r,i)=>{
  const y=233+243*i
  ctx.drawImage(panorama(i),0,47,440,122,76,y,888,211)
  b(76,y+211,888,4,gold)
  b(76,y,356,65,ink)
  text(p,say(r.name)+'   '+say(names[i]),91,y+44,31,milk,'left',321)
  b(808,y,156,56,ink)
  for(let z=0;z<3;z++)star(p,842+z*46,y+26,2.2,z<scores[i])
  if(withTrains)railcar(p,185+221*i,y+199,3.45,true,true,0)
 })
 text(p,(scores.every(Boolean)?t('四站全通','ALL STOPS CLEARED'):t('集章中','IN PROGRESS'))+'    '+scores.reduce((a,b)=>a+b,0)+' / 12',77,1277,28,milk,'left',405,true)
 text(p,'andyzhang666666.github.io',964,1277,26,gold,'right',461,true)
 return cv
}
// A short real-time arrival on each landscape. The download is always
// the complete, still artwork, even if tapped mid-animation.
export function arriveAtStops(p,paper,sec){
 const {ctx,glint}=p
 ctx.drawImage(paper,0,0)
 for(let i=0;i<4;i++){
  const y=233+243*i,u=Math.max(0,Math.min(1,(sec-.18*i)/.97))
  const x=8+(185+221*i-8)*(1-(1-u)**3)
  ctx.save()
  ctx.beginPath();ctx.rect(76,y,888,211);ctx.clip()
  railcar(p,x,y+199,3.45,true,true,sec)
  for(let j=0;j<7;j++){
   const z=(u+.06*j)%1
   if(z>.38||u===0||u>=1)continue
   glint(x-75-165*z,y+158-26*cos(j*15+u*2),Math.max(1,Math.round(8-z*23)),gold)
  }
  ctx.restore()
 }
}
export function download(cv,filename,notify){
 cv.toBlob(blob=>{
  if(!blob){notify(false);return}
  const a=document.createElement('a'),url=URL.createObjectURL(blob)
  a.href=url;a.download=filename;document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
  notify(true)
 },'image/png')
}

