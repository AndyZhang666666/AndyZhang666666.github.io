import {ink,blue,milk,gold,red,reef,crop,fanfare,puff,kitten,paper,star,lantern,rice,railcar} from './pixels.mjs'
import {clip,mailRoutes,flight,switches,trace,cameraFocus,markets} from './rules.mjs'
const {sin,cos,round,PI,max,min,abs,floor}=Math

function edge(p,y){
 const {b,l}=p
 b(0,y,360,180-y,ink);b(0,y+1,360,2,'#d4a395')
 b(0,y+4,360,180-y-4,'#575275')
 for(let j=0;j<2;j++)for(let i=0;i<17;i++){
  const x=i*24-17+j*9,v=y+4+j*7
  b(x,v,23,5,'#a86c69');b(x,v,23,1,'#f0ad7e')
  b(x+6,v+3,8,1,'#cb8e68');l(x,v+1,x+2,v+3,'#d1896a')
 }
}
function ribbon(p,x,y,w,h,clr){
 const {b,l}=p
 b(x,y,w,h,ink);b(x+1,y+1,w-2,h-2,clr)
 l(x+2,y+1,x+w-4,y+1,milk)
}
function windsock(p,x,y,wind,time){
 const {b,l,poly}=p,d=wind>0?1:-1
 b(x-1,y,3,39,ink);b(x,y+1,1,38,milk);b(x-2,y-2,5,3,ink)
 for(let j=0;j<4;j++){
  const xx=x+d*(j*7),yy=y+j*1.5+2*sin(time*4-j*.7)
  const z=yy+1.5+sin(time*4-(j+1)*.7)-sin(time*4-j*.7)
  poly([[xx,yy],[xx+7*d,z],[xx+7*d,z+7-j],[xx,yy+8-j]],j%2?milk:red)
  l(xx,yy,xx+d*7,z,ink);l(xx,yy+8-j,xx+d*7,z+7-j,ink)
 }
}
export function mailScene(p,sky,s,t){
 const {b,l,o,frame,light,glint}=p
 const {x,y,wind}=mailRoutes[s.level],f=s.path||flight(s.level,s.angle)
 crop(p,sky)
 for(let j=0;j<10;j++){
  const xx=((j*57+(wind>0?1:-1)*t*(21+j)+36000)%399)-12,yy=13+(j*37)%116
  b(xx,yy,7+(j%4)*4,1,'#fff8d5b0');b(xx+9,yy+2,3,1,'#fff8d598')
 }
 // River, masonry piers, and tiny skiffs in the Avon gorge
 b(0,143,360,37,'#3f89a3');b(0,145,360,15,'#55b8c6')
 for(let i=0;i<65;i++)b((i*37-8*t%371+390)%371-11,143+i*13%34,6+i%13,1,i%3?'#80dfcf':'#ffe7a4')
 for(let i=0;i<3;i++){
  const u=(i*124+t*(6+i*3))%404-24,v=153+i*10
  b(u,v,20,2,ink);b(u+2,v+2,15,2,'#8b3940');b(u+5,v-4,8,4,milk)
  b(u+7,v-7,3,4,red);b(u+1,v+4,22,1,milk)
 }
 for(const x0 of [-12,324]){
  b(x0,150,63,30,ink);b(x0+2,152,59,28,'#b35c51')
  for(let i=0;i<4;i++)for(let n=0;n<4;n++)b(x0+n*15-i%2*6+3,155+i*6,14,4,i%2?'#e48551':'#ce7354')
  b(x0-2,149,66,2,'#ffcc7c');b(x0-2,146,66,3,ink)
 }
 windsock(p,wind>0?6:30,70,wind,t)
 kitten(p,17,145,1,'open',t,1.3)
 // A letter box below a striped balloon, centered on the actual hitbox.
 const a=y-45+round(sin(t*2.4))
 l(x-16,a+6,x-9,y-8,ink);l(x+16,a+6,x+9,y-8,ink)
 o(x,a,20,21,ink);o(x,a,18,20,'#b6293f')
 o(x-2,a-1,16,19,'#ff513e');o(x-2,a-1,11,19,milk);o(x-2,a-1,5,19,'#f14d37')
 b(x-14,a-9,2,6,'#ffc883');b(x-6,a+17,13,4,ink);b(x-5,a+17,11,2,gold)
 light(x,y,27,'#ffd660')
 frame(x-18,y-13,37,27,ink,red)
 frame(x-12,y-8,25,17,ink,milk,1)
 l(x-11,y-7,x,y,'#b2333c');l(x,y,x+11,y-7,'#b2333c')
 for(const d of [-1,1]){
  b(x-23,y+16*d,47,1,milk);b(x-23,y+16*d+1,47,1,ink)
  b(x-22,y-2+d*14,2,5,ink)
 }
 if(s.old)for(let i=1;i<=38;i++){
  const q=s.old.point(i/38*s.old.duration);b(q.x,q.y,2,2,i%3?'#663451bc':milk)
 }
 const released=s.phase==='flying'||s.phase==='won'||s.phase==='miss'
 const done=s.phase==='won'
 const step=clip(s.elapsed,0,f.duration)
 // The preview stops at the postmark, so the rest of the arc has to be inferred.
 for(let i=0;i<50;i++){
  const d=i/50
  if(d>(released?step/f.duration:.62))break
  const v=f.point(d*f.duration)
  if(i%2||released){
   o(v.x,v.y,1.5,1.5,'#14254f');b(v.x-1,v.y-1,2,2,released?gold:milk)
  }
 }
 const caught=released&&step>=f.ts&&f.bonus
 if(!caught){
  light(f.stamp.x,f.stamp.y,16,'#ffe64a')
  star(p,f.stamp.x,f.stamp.y,1.32);glint(f.stamp.x+9,f.stamp.y-8,2+round(sin(t*5)))
 }else if(step-f.ts<.56)fanfare(p,f.stamp.x,f.stamp.y,step-f.ts)
 if(done){
  fanfare(p,x,y,t);b(x-8,y-2,17,3,reef);b(x-1,y-9,3,17,reef)
 }else{
  const q=f.point(released?step:0),next=f.point((released?step:0)+.01)
  paper(p,q.x,clip(q.y,9,170),Math.atan2(next.y-q.y,next.x-q.x))
 }
}
const CELL=46,X=65,Y=21
export function tileXY(i){return [X+CELL*(i%5)+CELL/2,Y+CELL*floor(i/5)+CELL/2]}
export const grid={size:CELL,x:X,y:Y}
const dirs={1:[0,-1],2:[1,0],4:[0,1],8:[-1,0]}
function pathSegment(k,entry,out){
 const [x,y]=tileXY(k),[a,u]=dirs[entry],[d,v]=dirs[out]
 return {at(t){
  const step=CELL*.5
  if(a===-d&&u===-v)return [x+step*(a*(1-t)+d*t),y+step*(u*(1-t)+v*t)]
  const r=PI/2*t
  return [x+step*((1-sin(r))*a+(1-cos(r))*d),y+step*((1-sin(r))*u+(1-cos(r))*v)]
 }}
}
function tracks(p,at,lit=false,blocked=false){
 const {b,l}=p
 const colour=blocked?'#ff927d':reef
 const broad=lit?colour:'#bbc6d0'
 for(let i=0;i<24;i++){
  const v=at(i/24),z=at((i+1)/24)
  l(...v,...z,ink,12)
 }
 for(let i=1;i<24;i+=4){
  const [x,y]=at(i/24)
  b(x-5,y-5,11,11,lit?'#139388':'#72606a')
 }
 for(const [w,k] of [[8,broad],[5,'#222a44']]){
  for(let i=0;i<24;i++)l(...at(i/24),...at((i+1)/24),k,w)
 }
 for(let i=1;i<24;i+=4){
  const [x,y]=at(i/24);b(x-1,y-1,3,3,lit?colour:'#827282')
 }
}
// Continuous route in tile units, including the ramps at the terminal buildings.
export function routePoint(run,q){
 if(q<1)return [30+(X-30)*q,90]
 const n=floor(q)-1
 if(n<run.way.length){
  const s=run.way[n]
  return pathSegment(s.pos,s.entry,s.out).at(q-floor(q))
 }
 const seg=run.way.at(-1)
 if(run.at!==-1)return seg?pathSegment(seg.pos,seg.entry,seg.out).at(.98):[64,90]
 return run.ok?[295+32*min(1,q-run.way.length-1),90]:[293,90]
}
export function signalScene(p,sky,s,t){
 const {b,l,o,glint,light,ctx,frame}=p
 crop(p,sky);b(0,140,360,40,'#2e5474');b(0,0,360,180,'#15265655')
 for(let i=0;i<52;i++)b((i*79+sin(t+i)*4+360)%361,144+(i*3)%35,i%12+1,1,i%3?'#85c8d5':'#ffdb7a')
 for(let i=0;i<4;i++)b(0,154+i*6,360,1,'#c4e8fa33')
 frame(60,16,240,148,ink,'#405e81',3)
 const set=switches[s.level],run=s.run||trace(s.level,s.tiles)
 const test=s.phase==='running'||s.phase==='won'||s.phase==='miss'
 const done=s.phase==='won',at=s.q||0
 const picked=test&&run.way.some((k,i)=>k.pos===set.proof&&at>=i+1.36)
 tracks(p,u=>[0+u*X,90],true)
 tracks(p,u=>[295+u*65,90],run.ok&&test&&at>run.way.length+1)
 for(const [i,m] of s.tiles.entries()){
  const [x,y]=tileXY(i),turn=i in set.scramble,mark=set.proof===i,hint=s.hint===i
  const order=run.way.findIndex(q=>q.pos===i),lit=order>=0&&at>=order+1
  const bg=hint?'#ffda54':mark?'#44bae2':turn?'#feb94c':'#557792'
  frame(x-23,y-23,46,46,ink,bg,1)
  b(x-21,y-21,42,3,mark?'#a3fbfa':turn?'#fff19f':'#83afbe')
  b(x-21,y+18,42,3,turn?'#c8763e':'#395171')
  if(!m){
   for(const xx of [-10,7]){
    o(x+xx,y+5,8,6,'#355473');o(x+xx,y,7,8,'#225254');o(x+xx-1,y-2,6,6,'#338278')
    b(x+xx-4,y-7,6,2,'#68c29a');b(x+xx-1,y+1,2,11,'#443f4d')
   }
   continue
  }
  const [a,d]=[1,2,4,8].filter(k=>k&m)
  tracks(p,pathSegment(i,a,d).at,lit,run.reason==='skip')
  if(turn){
   const cx=x+12,cy=y-13
   o(cx,cy,7,7,ink);o(cx,cy,5,5,'#e98932')
   b(cx-3,cy-2,2,4,milk);b(cx-1,cy-3,4,2,milk);b(cx+2,cy-2,1,4,milk)
   b(cx+1,cy+1,4,1,milk);b(cx+2,cy+2,2,1,milk);b(cx+2,cy+3,1,1,milk)
   if(hint){for(const j of [-1,1]){b(x-20,y+j*20,41,2,milk);b(x+j*20,y-20,2,41,milk)}}
  }
  if(mark){
   const xx=x-11,yy=y-12
   frame(xx-8,yy-8,17,17,ink,picked?reef:milk,2)
   if(picked){l(xx-4,yy,xx-1,yy+3,ink,2);l(xx-1,yy+3,xx+4,yy-3,ink,2)}
   else{b(xx-3,yy-4,7,2,'#206d99');b(xx-3,yy,7,1,ink);b(xx-3,yy+3,5,1,ink);glint(xx+12,yy-1,2+round(cos(t*4)))}
  }
 }
 // Origin depot and safety gantry.
 for(let i=0;i<2;i++){
  const x=i?326:29
  frame(x-19,52,39,29,ink,i?'#f24e44':'#138578')
  b(x-21,50,44,5,ink);b(x-20,50,41,2,milk)
  for(let j=0;j<3;j++){frame(x-15+j*11,59,9,13,ink,'#ffc65d',1);b(x-12+j*11,59,1,11,ink)}
  b(x-20,74,43,5,ink);b(x-19,75,41,2,gold)
  frame(x-19,96,39,6,ink,'#b7b7a0')
 }
 for(const x of [49,308]){
  b(x-1,69,3,22,ink);frame(x-5,58,11,19,ink,blue)
  const pass=x===49||picked
  for(let j=0;j<2;j++){
   const y=63+j*8,on=pass?j:!j
   if(on)light(x,y,10,pass?reef:'#ff4732')
   o(x,y,3,3,on?pass?reef:red:ink)
  }
 }
 if(!picked){
  b(305,81,5,19,ink);for(let i=0;i<4;i++){b(306,81+i*5,3,3,red);b(306,84+i*5,3,2,milk)}
 }
 const [tx,ty]=routePoint(run,at)
 if(test&&!done){
  for(let i=0;i<5;i++)o(tx-2-sin(i)*4,ty-i*4-7,1+i*.55,2,'#ffffee85')
 }
 railcar(p,tx,ty+6,.71,!s.shortcut,true,t)
 if(done)fanfare(p,327,71,t)
 if(s.phase==='miss'){
  o(tx,ty-22,9,9,ink);o(tx,ty-22,8,8,red);b(tx-1,ty-28,3,8,milk);b(tx-1,ty-18,3,2,milk)
 }
}


function coach(p,x,t,n){
 const {b,l,frame,o}=p,body='#cc3836'
 frame(x-38,100,76,55,ink,body)
 b(x-38,103,76,5,'#fa7651');b(x-38,105,76,2,'#feac60')
 b(x-38,135,76,7,'#fff0ad');b(x-38,136,76,1,milk)
 b(x-38,148,76,5,'#853149');b(x-32,98,58,3,ink);b(x-29,98,52,1,'#ffcf8a')
 b(x-37,109,75,2,ink)
 frame(x-23,109,46,27,ink,'#395775')
 b(x-20,111,40,4,'#7996a3')
 for(let i=0;i<3;i++)l(x-20+i*4,125,x-12+i*4,116,'#678b9c',2)
 if(!n||n%3!==0){
  const who=n===0?0:(Math.abs(n*3)%5)+1
  kitten(p,x,141,who,n===0?'happy':'open',t,n===0?1.5:1.17)
  b(x-21,134,42,6,'#fff0ad')
  if(!n){
   for(let j=0;j<11;j++){
    const y=123+round(2*sin(t*7+j*.45))
    b(x-15-j*2,y,3,5,ink);b(x-15-j*2,y+1,3,3,'#ff2e3e')
   }
   for(const i of [-11,6]){frame(x+i,132,7,6,ink,milk,1);b(x+i+2,134,1,3,'#eb9761')}
  }
 }else{
  frame(x-9,121,23,13,ink,'#bb743b');frame(x-3,117,9,6,ink,gold,1);b(x-7,125,17,2,gold)
 }
 b(x-37,145,74,2,red)
 for(let i of [-1,1]){
  const xx=x+i*30
  frame(xx-6,111,12,23,ink,'#456881')
  b(xx-4,113,8,4,'#ffc362');b(xx-4,135,9,2,gold);o(xx,154,6,5,ink);o(xx,154,3,3,'#856268')
 }
}
export function lensScene(p,sky,x,t){
 const {b,l,o}=p
 crop(p,sky)
 // Kite, a fixed subject to balance the fast foreground.
 let u=184+6*cos(.63*t),v=24+5*sin(.5*t),a=u,z=v
 for(let i=1;i<24;i++){
  const w=u-sin(i*.46+2*t)*3.7-i*.62,h=v+i*1.9
  l(a,z,w,h,'#bc4242');a=w;z=h
  if(i===8||i===17)b(a-1,z,4,2,red)
 }
 p.poly([[u-11,v],[u,v-10],[u+10,v],[u,v+11]],'#af3241')
 p.poly([[u-10,v],[u,v-9],[u+9,v]],'#fff4a3')
 l(u,v-9,u,v+10,'#954245');l(u-11,v,u+10,v,'#783a41')
 for(let j=0;j<7;j++){
  const xx=64+j*8+7*sin(t*.31),yy=37+sin(j*6+t)*4+j%3*4,g=round(2*sin(t*5+j))
  l(xx,yy,xx-2,yy-g,ink);l(xx,yy,xx+2,yy-g,ink)
 }
 for(let j=-6;j<=6;j++)if(x+76*j>-43&&x+76*j<404)coach(p,x+76*j,t,j)
 edge(p,159)
 // A bank of ginkgo leaves; keep the frame legible at the left third.
 for(let i=0;i<43;i++){
  const xx=i*29%386-12,y=176+3*sin(i)
  o(xx,y,9,6,i%3?'#933230':'#cc4d27');o(xx-3,y-3,7,4,i%2?'#ed7f24':'#ffad20')
  b(xx-4,y-7,3,2,'#ffcd34')
 }
 for(let i=0;i<33;i++){
  const xx=(i*53+6*t+7*sin(i+t)+400)%371
  const y=(i*31+t*17)%183
  if(y>95&&y<141&&abs(x-xx)<27)continue
  b(xx,y,3+round(2*cos(i+t*4)),2,i%2?'#ffdb52':'#ff982c');b(xx+1,y+2,2,1,'#b6402d')
 }
}
export function snapScene(p,sky,s,t){
 const {b,frame,glint}=p,x=s.x,focus=abs(x-cameraFocus)<=26
 lensScene(p,sky,x,t)
 if(s.phase==='won')return
 // The registration marks belong to the viewfinder only. The export uses
 // the frozen exposure underneath, with no new randomness or clock.
 const k=focus?reef:milk
 const bracket=(x,y,w,h,u,k)=>{
  for(let n=0;n<2;n++)for(let m=0;m<2;m++){
   const a=x+n*w,v=y+m*h
   b(a-u*n-1,v-1,u+3,4,ink);b(a-1,v-u*m-1,4,u+3,ink)
   b(a-u*n,v,u+1,2,k);b(a,v-u*m,2,u+1,k)
  }
 }
 bracket(7,7,345,165,12,milk)
 bracket(cameraFocus-30,90,58,53,11,k)
 if(focus){glint(154,97,4,reef);glint(84,144,3)}
 b(13,14,41,12,ink);b(16,17,6,6,focus?reef:red)
 p.label(focus?'AF ✓':'AF',37,23,9,milk)
 frame(318,13,21,11,ink,milk,1);b(339,16,2,5,ink)
 for(let i=0;i<3;i++)b(321+i*5,16,4,5,'#25c9a5')
}
function cart(p,t,price,stock){
 const {b,o,l,frame,label,poly}=p
 b(2,114,120,48,ink)
 for(let j=0;j<6;j++){
  const x=9+j*19
  b(x,42,6,81,ink);b(x+1,44,3,76,'#843848')
  if(j>0&&j<5){b(x,48,5,57,'#3a213e');b(x,60,5,51,'#753b45')}
 }
 frame(15,38,88,70,ink,'#b55647',2)
 b(16,57,86,14,'#6c3044');b(16,70,96,3,ink)
 for(let i=0;i<8;i++){
  const x=19+i*10
  b(x,62,7,8,'#eea342');b(x+2,58,3,4,milk);b(x,65,7,2,i%2?red:milk)
 }
 for(let j=0;j<10;j++){
  const x=3+j*12
  poly([[x+7-j,19],[x+20-j,19],[x+12,44],[x,44]],j%2?'#ffda8f':'#f65134')
  b(x,43,12,4,ink);o(x+5,43,6,5,ink);o(x+5,42,5,4,j%2?'#ffdc86':'#c22b3b')
  b(x,37,12,4,j%2?'#ffecbb':'#fb704a')
 }
 b(9,17,110,3,ink);b(9,20,110,2,'#ff9d55')
 frame(32,8,64,24,ink,'#e02c37')
 frame(35,11,58,18,'#ffbf66','#d3332b',1)
 label('便 当',64,25,14,milk)
 for(let i=0;i<6;i++)b(17+i*17,39,2,2,milk)
 lantern(p,119,61,t)
 kitten(p,49,109,0,'happy',t,1.83)
 frame(35,62,28,11,ink,milk,2);o(40,62,6,4,milk);o(58,62,6,4,milk);o(48,61,7,5,milk)
 b(47,65,4,4,red)
 frame(10,88,22,17,ink,'#727a8a',2);frame(8,86,26,5,ink,milk,1);b(13,92,4,10,'#adbab1')
 puff(p,17,86,t);puff(p,23,86,t+.35)
 b(0,103,127,9,ink);b(2,104,123,5,'#ed9652');b(2,104,123,2,'#ffcf79')
 b(5,112,112,43,'#8d474b')
 for(let i=0;i<11;i++)b(7+i*10,112,7,42,i%2?'#c75e39':'#bd553a')
 for(const u of [17,99]){o(u,157,10,10,ink);o(u,157,6,6,'#8e645a');o(u,157,3,3,'#ffc466')}
 for(let i=0;i<stock;i++)rice(p,80+(i%2)*21,102-floor(i/2)*10,.95)
 frame(30,115,62,36,ink,'#fff6c9')
 label('¥'+price,61,141,23,'#a82934')
 b(35,118,3,3,'#b17b4b');b(84,118,3,3,'#b17b4b')
}
export function nightScene(p,sky,s,t){
 const {b,frame,label,glint,o,l,light}=p
 const wave=s.turn||null
 const order=wave?wave.guests:markets[s.level][s.history.length]||[]
 const others=order.length,x0=others<4?178:153,dx=others<=1?0:min(51,(331-x0)/(others-1))
 const progress=wave?clip(s.elapsed/1.07,0,1):0
 crop(p,sky)
 b(0,116,360,62,'#292954')
 for(let i=0;i<51;i++)b(127+sin(t*2+i)*4+i*173%238,116+(i*71%19),i%11+1,1,i%3?'#875387':'#ffc273')
 b(121,120,239,3,ink);b(121,120,239,1,'#bd6871')
 for(let j=0;j<17;j++)b(124+j*16,120,2,18,ink)
 edge(p,137)
 for(let j=0;j<6;j++){
  b(123+j*40,164,38,1,'#efac7f');b(115+j*40,165,2,15,ink)
 }
 for(let j=123;j<367;j++){
  const v=round(4+15*sin((j-105)/79))
  b(j,v,1,2,ink)
  if(j%21===0){b(j,v,1,6,ink);o(j,v+6,2,2,milk);light(j,v+6,9,'#ffb752')}
 }
 lantern(p,342,21,t+.4)
 let given=0,eligible=0
 order.forEach((money,i)=>{
  const x=round(x0+dx*i),y=152,j=wave?wave.seats.indexOf(i):-1
  const would=money>=s.price&&eligible<s.ledger.left
  if(would)eligible++
  const act=j>=0,anim=act?clip((progress-.45*j/max(1,wave.seats.length-1))/.52,0,1):0,got=anim>=1
  const stripe=(i+s.history.length*3+(wave?-3:0)+s.level)%6
  o(x,y+1,15,4,'#24203998')
  kitten(p,x,y-round(3*sin(PI*anim)),stripe,got?'happy':'open',t,1.2)
  const stamp=wave?act:would
  const py=97+round(sin(t*2+i)*1.1)
  frame(x-15,py,31,18,ink,stamp?gold:milk)
  b(x-3,py+17,6,3,ink);b(x-2,py+16,4,2,stamp?gold:milk);b(x-1,py+19,2,2,ink)
  label('¥'+money,x,py+13,11,ink)
  if(got){given++;rice(p,x+4,151,.85);glint(x+13,py-4,2+round(sin(t*10)),gold)}
  else if(anim){
   rice(p,round(92+anim*(x-92)),round(87+anim*64-67*sin(PI*anim)))
   o(x-anim*(x-85),py+13-50*sin(PI*anim),4,5,gold);b(x-anim*(x-85),py+10-50*sin(PI*anim),1,6,'#a3452d')
  }
 })
 const remain=wave?wave.left+wave.seats.length-given:s.ledger.left
 cart(p,t,s.price,remain)
 if(s.phase==='won'){fanfare(p,176,50,t);fanfare(p,304,54,t+.7)}
}

