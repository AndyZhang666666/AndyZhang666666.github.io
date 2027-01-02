// A common one-pixel pen. All graphics use the same 360 × 180 game screen.
export const ink='#191c39',blue='#2c3862',milk='#fff5d0',gold='#ffdc4a',red='#eb433c',reef='#68f3d0'
const {round,abs,max,sin,cos,PI}=Math
export function pen(ctx){
 ctx.imageSmoothingEnabled=false
 const b=(x,y,w,h,k)=>{
  if(w<=0||h<=0)return
  ctx.fillStyle=k;ctx.fillRect(round(x),round(y),round(w),round(h))
 }
 const l=(x,y,r,s,k,w=1)=>{
  const steps=Math.ceil(max(abs(x-r),abs(y-s),1)),offset=(w-1)*.5
  for(let i=0;i<=steps;i++)b(x+(r-x)*i/steps-offset,y+(s-y)*i/steps-offset,w,w,k)
 }
 const o=(x,y,rx,ry,k)=>{
  for(let i=-round(ry);i<=round(ry);i++){
   const a=round(rx*Math.sqrt(max(0,1-(i/(ry+.2))**2)))
   b(x-a,y+i,2*a+1,1,k)
  }
 }
 function poly(points,k){
  const y=points.map(v=>v[1])
  for(let j=Math.min(...y);j<=Math.max(...y);j++){
   const cuts=[]
   points.forEach(([a,u],i)=>{
    const [d,v]=points[(i+1)%points.length]
    if((u<=j&&v>j)||(v<=j&&u>j))cuts.push(a+(d-a)*(j-u)/(v-u))
   })
   cuts.sort((a,b)=>a-b)
   for(let i=1;i<cuts.length;i+=2)b(round(cuts[i-1]),j,round(cuts[i])-round(cuts[i-1])+1,1,k)
  }
 }
 function glint(x,y,s=2,k=milk){
  b(x-s,y,2*s+1,1,k);b(x,y-s,1,2*s+1,k)
  if(s>2)b(x-1,y-1,3,3,k)
  b(x,y,1,1,'#fff')
 }
 function light(x,y,r,k){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,k+'a6');g.addColorStop(1,k+'00');b(x-r,y-r,r*2,r*2,g)
 }
 const frame=(x,y,w,h,k=ink,bg=milk,r=2)=>{
  b(x,y,w,h,k);b(x+r,y+r,w-r*2,h-r*2,bg)
 }
 const label=(s,x,y,sz,k=ink,align='center')=>{
  ctx.font='bold '+sz+'px Menlo, "PingFang SC", sans-serif';ctx.textAlign=align
  ctx.fillStyle=k;ctx.fillText(s,round(x),round(y))
 }
 return {b,l,o,poly,glint,light,frame,label,ctx}
}
export function layer(w=360,h=180){
 const cv=document.createElement('canvas')
 cv.width=w;cv.height=h;return cv
}
export function crop(p,scene,sy=0){
 const {ctx}=p
 ctx.drawImage(scene,0,sy,440,176-sy,0,0,360,Math.round((176-sy)*360/440))
}
export function fanfare(p,x,y,t,seed=0){
 const {glint,b}=p
 for(let i=0;i<32;i++){
  const a=(i*137+seed)*PI/180,u=(t*.68+6+(i%5)*.075)%1
  const dist=(13+(i%8)*5)*(1-(1-u)**3),k=[gold,milk,reef,'#ff8868'][i%4]
  const xx=x+cos(a)*dist,yy=y+sin(a)*dist+u*u*12
  if(u>.88)continue
  if(i%4===0)glint(xx,yy,1+round(2*(1-u)),k)
  else b(xx,yy,u>.69?1:2,2,k)
 }
}
export function puff(p,x,y,t){
 for(let i=0;i<4;i++){
  const u=(t*.53+i/4)%1,xx=x+sin(u*8.2)*3,yy=y-23*u
  p.o(xx,yy,1+u*3,2+u*2,u>.66?'#fffbdf68':'#ffffddb0')
 }
}
const furs=[['#ffad55','#c66036'],['#dfecfc','#8092bb'],['#9785b1','#4e436b'],['#ffe1ac','#b6835c'],['#fb8761','#9b3646'],['#80c9b6','#2e706d']]
export function kitten(p,x,y,n=0,pose='happy',t=0,s=1){
 const {ctx}=p,[main,shade]=furs[n%furs.length]
 const scarf=[red,'#3880d5',gold,'#0ba68b','#632e6e','#ef4b57'][n%6]
 const {b,l,o}=p
 ctx.save();ctx.translate(round(x),round(y));ctx.scale(s,s)
 // Tail, shoes and scarf are articulated separately from the head.
 const bob=round(sin(t*3+n)*.7)
 for(let j=0;j<9;j++){
  const h=-10+j+(j<5?0:-2*(j-4))+round(sin(t*4+n+j*.35))
  b(-5-j,h,4,5,ink);b(-4-j,h+1,2,3,j>6?milk:main)
 }
 o(0,-6,8,6,ink);o(0,-6,7,5,shade)
 o(1,-5,5,4,milk)
 for(const j of [-6,2]){
  b(j,-3,5,4,ink);b(j+1,-2,3,2,milk)
 }
 b(-8,-11,17,5,ink);b(-7,-10,15,3,scarf);b(-6,-10,8,1,'#ffffff88')
 b(2,-8,4,5,ink);b(3,-8,2,4,scarf)
 ctx.translate(0,bob)
 // Triangular ears, white muzzle, two-tone fur.
 for(const j of [-1,1]){
  for(let r=0;r<6;r++){
   const a=j<0?-9:7-r
   b(a,-25+r,r+3,1,ink)
   if(r)b(a+1,-25+r,1+r,1,main)
   if(r>=3)b(j<0?-7:8-r,-25+r,r-2,1,'#eb6d65')
  }
 }
 b(-10,-19,21,7,ink);b(-9,-20,19,10,ink);b(-7,-11,15,2,ink)
 b(-8,-20,17,9,main);b(-9,-18,19,6,main);b(-7,-12,15,2,main)
 b(-8,-13,17,2,shade);b(-6,-11,13,1,shade)
 for(const j of [-3,0,3])b(j-1,-20,2,j?2:3,shade)
 b(-4,-14,10,4,milk);b(-2,-15,6,3,milk)
 for(const xx of [-5,5]){
  if(pose==='happy'||pose==='nap'||(t+n*.37)%3.1>2.94){
   l(xx-1,-15,xx,-16,ink);l(xx,-16,xx+1,-15,ink)
   if(pose==='nap')b(xx-1,-15,3,1,ink)
  }else{
   b(xx,-17,2,3,ink);b(xx,-17,1,1,'#fff')
  }
  b(xx-1,-13,3,1,'#fa6d54')
 }
 b(0,-14,2,1,'#923141');b(0,-13,1,1,ink)
 if(pose==='happy'){b(-1,-12,4,2,ink);b(0,-11,2,1,'#ff6462')}
 if(n%6===1){b(-8,-24,16,4,ink);b(-7,-23,14,2,'#5074a4');b(-9,-21,19,1,ink);b(-1,-23,3,2,gold)}
 if(n%6===2){b(-8,-18,17,1,ink);for(let j of [-7,3]){b(j,-18,6,4,ink);b(j+1,-17,2,1,milk)}}
 if(n%6===3){o(6,-22,3,3,'#f84d6c');b(5,-23,3,3,gold)}
 if(n%6===5){b(-7,-24,15,4,ink);b(-6,-24,13,3,red);b(3,-22,8,1,ink)}
 ctx.restore()
}
export function paper(p,x,y,angle=0,s=1){
 const {ctx,poly,l}=p
 ctx.save();ctx.translate(round(x),round(y));ctx.rotate(angle);ctx.scale(s,s)
 poly([[-13,-8],[15,0],[-6,9],[-6,3]],ink)
 poly([[-11,-6],[12,0],[-6,1]],milk)
 poly([[-5,2],[11,0],[-4,7]],'#9ddcf7')
 poly([[-11,-6],[5,-1],[-9,-4]],'#ff7953')
 l(-5,2,5,0,'#465da3')
 ctx.restore()
}
export function star(p,x,y,s=1,on=true){
 const {ctx,poly,b}=p
 ctx.save();ctx.translate(round(x),round(y));ctx.scale(s,s)
 const points=[[0,-8],[3,-3],[9,-2],[5,2],[6,8],[0,5],[-6,8],[-5,2],[-9,-2],[-3,-3]]
 poly(points,ink);poly(points.map(([a,z])=>[a*.77,z*.77]),on?gold:'#596588')
 if(on){b(-3,-2,3,1,milk);b(-1,-4,1,3,milk);b(3,3,1,2,'#fe9625')}
 ctx.restore()
}
export function lantern(p,x,y,t=0){
 const {light,b,o}=p
 light(x,y,17+2*sin(t),'#ff8a46')
 b(x-3,y-8,7,17,ink);b(x,y+7,1,8,'#ffe461')
 o(x,y,6,7,'#8c2552');o(x-1,y-1,5,6,'#ff4732')
 b(x-4,y-4,2,6,'#ffb24e');b(x,y-6,2,11,'#ff9333')
 b(x-3,y-6,7,1,'#ffdc54');b(x-3,y+6,7,1,gold)
}
export function rice(p,x,y,s=1){
 const {ctx,b,l,o}=p
 ctx.save();ctx.translate(round(x),round(y));ctx.scale(s,s)
 b(-9,-5,19,6,ink);b(-8,-4,17,4,red);b(-7,-3,15,1,'#ff9564')
 b(-10,-9,21,5,ink);b(-9,-8,19,3,milk);b(-7,-9,5,1,milk)
 o(4,-7,2,1,'#fd7630');b(-1,-10,2,9,ink);b(0,-10,1,9,'#44605c')
 l(-8,-11,7,-14,ink);l(-8,-12,7,-15,'#f9c35c')
 ctx.restore()
}
export function railcar(p,x,y,s=1,gilded=false,cat=false,t=0){
 const {ctx,b,frame,o}=p
 ctx.save();ctx.translate(round(x),round(y));ctx.scale(s,s)
 const deep=gilded?'#b95721':'#982235',hot=gilded?'#ffad25':red,lite=gilded?'#ffe775':'#ff9360'
 for(const j of [-13,12]){o(j,-1,4,4,ink);o(j,-1,2,2,'#838cad');b(j,-1,1,1,milk)}
 b(-22,-19,44,17,ink);b(-20,-22,38,21,ink);b(-21,-18,42,14,deep);b(-19,-21,36,16,hot)
 b(-17,-24,32,3,ink);b(-16,-23,30,2,milk);b(-18,-20,33,2,lite);b(-21,-9,42,3,milk)
 for(const n of [-18,-9,1,11]){
  frame(n,-17,8,7,ink,'#397097',1);b(n+1,-16,6,2,'#96efee')
  if(n===1&&cat){kitten(p,5,-9,0,'open',t,.48);b(n-1,-10,10,1,milk)}
 }
 b(18,-7,3,2,gold);b(-21,-5,2,2,gold);b(-10,-4,21,1,lite)
 ctx.restore()
}

