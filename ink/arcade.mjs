import {vista,ready,atlasesReady} from './scenic.mjs'
import {route,landscape,say} from './scenery.mjs'
// A small, hand-drawn railway. All coordinates are logical pixels.
const $=s=>document.querySelector(s)
const root=document.documentElement,hero=$('#top'),land=$('.rail-land'),screen=$('#rail-sky'),name=$('#rail-name')
const twopi=Math.PI*2, {sin,cos,round,ceil,floor,abs,min,max,sqrt}=Math
let c,seed=17,W,H,R,Y,G,AX,AY,stage=0,th=.028,wind=0,front,city,sky,clouds,train,jump=0,before=0,elapsed=0,raf,moving=false,slide=0,prev=null
const rng=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
const rand=(a,b)=>floor(rng()*(b+1-a))+a,one=a=>a[rand(0,a.length-1)]
const ink='#1a2c43',cream='#fff8d7',sun='#ffcc47',red='#f55238',dark='#112139'
const palette=route.map(v=>v.sky)
let P=palette[0]
function block(x,y,w,h,k){c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h))}
function dot(x,y,k){block(x,y,1,1,k)}
function line(x,y,x1,y1,k,b=1){
 const d=ceil(max(abs(x1-x),abs(y1-y),1))
 for(let i=0;i<=d;i++)block(x+i*(x1-x)/d,y+i*(y1-y)/d,b,b,k)
}
function oval(x,y,r,h,k){
 r=ceil(r);h=max(1,ceil(h))
 for(let j=-h;j<=h;j++){let dx=round(r*sqrt(1-j*j/(h+.2)**2));block(x-dx,y+j,2*dx+1,1,k)}
}
function ring(x,y,r,k){
 for(let a=0;a<twopi;a+=.5/r)dot(x+r*cos(a),y+r*sin(a),k)
}
function tri(x,y,r,h,k){for(let i=0;i<h;i++){let w=round(r*i/h);block(x-w,y+i,2*w+1,1,k)}}
function make(w=W,h=H){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;c=cv.getContext('2d');c.imageSmoothingEnabled=false;return cv
}
function paste(canvas,x=0,y=0){if(canvas?.width&&canvas.height)c.drawImage(canvas,round(x),round(y))}
// Draw a lettering set on an integer grid, including the three-character name.
function type(){
 const mask=make(77,27)
 const paint=(dx,dy,k)=>{
  let x=3+dx,y=2+dy
  const l=(a,b,u,v,t=3)=>line(x+a,y+b,x+u,y+v,k,t)
  l(0,0,4,0);l(4,0,4,6);l(1,6,4,6);l(1,6,0,12);l(0,12,4,12);l(4,12,4,18);l(1,18,4,18)
  l(10,0,10,18);l(10,18,13,16);l(9,8,18,8);l(14,5,18,0);l(14,10,16,15);l(16,15,19,18)
  x+=24;l(2,3,13,1);l(13,1,16,0);l(9,3,9,18);l(0,9,18,9)
  x+=24;for(const o of [0,11]){l(o,0,o+7,0);l(o+7,0,o+7,18);l(o+4,18,o+7,18);l(o+1,5,o+3,7,2);l(o,13,o+3,10,2)}
 }
 for(const [v,k] of [[2,ink],[1,'#ee5c36'],[0,ink]])for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)paint(x,v+y,k)
 paint(0,0,cream)
 const badge=$('#nav .nav-logo svg')
 if(badge){
  badge.setAttribute('viewBox','0 0 35 29')
  badge.innerHTML='<path fill="#102742" d="M3 3h22v3h4v4h3v7h3v5h-4v4h-5v-3H9v3H4v-3H1V6h2z"/><path fill="#f04a33" d="M3 6h21v2h3v4h3v7H3z"/><path fill="#ffe8ae" d="M3 13h24v3H3zM6 4h17v2H6z"/><path fill="#112a43" d="M5 8h5v5H5zM12 8h5v5h-5zM20 8h5v2h2v3h-7zM20 16h4v3h-4z"/><path fill="#a9ecff" d="M5 8h4v2H5zM12 8h4v2h-4zM20 8h4v2h-4z"/><path fill="#ffdd62" d="M28 14h2v3h-2z"/>'
 }
 name.width=77;name.height=27
 c=name.getContext('2d');paste(mask)
 const sign=$('#rail-sign'),word=make(64,8)
 const abc=['0e11111f111111','11191915131311','1e11111111111e','11110a04040404','00000000000000','1f01020408101f','1111111f111111','0e11111f111111','11191915131311','0e11101711110e']
 abc.forEach((a,i)=>{for(let j=0;j<7;j++)for(let k=0;k<5;k++)if(parseInt(a.slice(j*2,j*2+2),16)&(1<<(4-k)))dot(i*6+k+(i>4?-1:0),j,ink)})
 const tag=make(61,9)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)paste(word,1+i,1+j)
 c.globalCompositeOperation='source-in';block(0,0,61,9,cream)
 c.globalCompositeOperation='source-over';paste(word,1,1)
 sign.textContent='';sign.append(tag)
}
type()
function cloud(x,y,w){
 for(const dy of [3,0]){
  for(let i=0;i<11;i++){
   let h=w*(.08+.17*sin(i*.314))*(1+.18*cos(2*i))
   let k=dy?['#ffddb4','#d3f6ff','#ffb057','#f49ca0'][stage]:[cream,'#fffde4','#ffe6b2','#ffcebb'][stage]
   oval(x+w*i/10,y+dy-h*.57,w*.09,h*.62,k)
   if(i%3===0)block(x+w*i/10,y+dy,w*.18,1,k)
  }
 }
 block(x-w*.15,y+2,w*.8,1,cream)
 block(x+w*.55,y+3,w*.65,1,cream)
 block(x-w*.09,y+6,w*.25,1,cream)
}
function skyline(){
 sky=make()
 let g=c.createLinearGradient(0,0,0,Y)
 g.addColorStop(0,P[0]);g.addColorStop(.56,P[1]);g.addColorStop(1,P[2]);block(0,0,W,H,g)
 let x=W*(stage===3?.20:stage===2?.24:W<265?.88:.81),y=H*(W<265?.33:.274)
 oval(x,y,22,22,'#ffffdf77');oval(x,y,19,19,cream);oval(x,y,16,16,stage===2?'#fff0a1':'#ffe775')
 if(stage===3){oval(x,y,17,17,cream);oval(x+7,y-6,16,16,'#ae94db');for(let i=0;i<W*.18;i++)dot(rand(0,W),rand(5,Y*.67),cream)}
 for(let i=0;i<37;i++)block(rand(0,W),rand(.29*H,.67*H),rand(4,16),1,'#ffffff50')
 clouds=make(W*2,H)
 let delta=W<260?.16:.23
 for(let j=0;j<2;j++){
  const left=W*j
  cloud(left-19,Y*.68,delta*W+10);cloud(left+W*.80,Y*.63,delta*W+25)
  cloud(left+W*.1,Y*.44,delta*W*.45)
  cloud(left+W*.79,Y*.52,delta*W*.32)
  cloud(left+W*.15,Y*.8,delta*W)
  cloud(left+W*.61,Y*.82,delta*W)
  cloud(left+W*.47,Y*.76,delta*W*.53)
 }
}
function midpoint(x){return max(0,min(1,2.8-abs(x/W-.5)*10))}
function london(x,y){
 // Elizabeth Tower, gilded pinnacles and illuminated clock
 block(x-11,y-68,23,69,'#854951');block(x-10,y-68,17,68,'#f7bb65')
 for(let i=0;i<5;i++){
  block(x-9+i*3,y-52,2,52,'#bd6751');block(x-9+i*3,y-51,1,50,'#ffe598')
  for(let j=0;j<4;j++)block(x-9+i*3,y-50+13*j,2,8,'#7c5059')
 }
 for(let j=0;j<5;j++){block(x-11,y-54+j*13,23,2,'#904851');block(x-11,y-54+j*13,18,1,'#ffc76c')}
 tri(x,y-107,11,32,'#234453');tri(x-1,y-104,8,29,'#397171')
 line(x-1,y-104,x-8,y-76,'#83a984')
 block(x,y-118,1,18,ink);block(x-2,y-110,5,3,'#b45e42');block(x-1,y-116,3,2,'#febf4c')
 for(let j=0;j<3;j++)block(x-3-j*3,y-95+j*8,7+6*j,2,j===1?'#eea657':ink)
 block(x-9,y-79,19,10,'#d58b42');for(let j=0;j<7;j++)block(x-8+j*2,y-77,1,5,'#733f44')
 for(let i of [-11,9]){block(x+i,y-84,3,16,'#d3843b');tri(x+i+1,y-92,2,10,ink);block(x+i,y-81,1,10,'#ffda69')}
 block(x-12,y-71,25,20,'#75434b');block(x-11,y-70,21,19,'#f1a74e')
 for(let i of [0,1]){block(x-13,y-71+i*19,26,2,'#643f4e');block(x-12,y-71+i*19,22,1,'#f8d87e')}
 oval(x-1,y-61,9,9,ink);oval(x-1,y-61,8,8,'#fff4be')
 for(let i=0;i<12;i++)dot(x-1+sin(i*twopi/12)*7,y-61+cos(i*twopi/12)*7,ink)
 line(x-1,y-61,x+3,y-65,ink);line(x-1,y-61,x-4,y-64,ink)
 block(x-2,y-62,2,2,ink)
 for(let i=0;i<6;i++){block(x+8,y-69+3*i,1,2,'#b85a39')}
}
function wheel(x,y,r,t){
 const k='#4e7586'
 line(x,y,x-16,y+r+6,k,2);line(x,y,x+16,y+r+6,k,2)
 for(let i=0;i<20;i++){
  let a=i*twopi/20+t*.055,dx=x+cos(a)*r,dy=y+sin(a)*r
  if(i%2===0)line(x,y,dx,dy,'#9ab3b8')
  block(dx-2,dy-1,5,3,k);block(dx-1,dy-2,3,2,'#fffad2')
 }
 ring(x,y,r,k);ring(x,y,r-2,'#7f9aa7');oval(x,y,3,3,'#bf6148')
}
function balloon(x,y,r){
 oval(x,y,r,r+2,'#8a474b');oval(x,y-1,r-1,r+1,'#f45133');oval(x-2,y-1,.48*r,r+1,'#ffe17b');oval(x-3,y-1,.24*r,r,'#eb6641')
 block(x-3,y+r+2,6,2,'#6b444f');block(x-2,y+r+5,4,3,'#aa5c48')
}
function village(){
 city=make()
 landscape(c,stage,W,H,Y)
 if(stage===1){
  const tower=make(31,122);london(15,120)
  c=city.getContext('2d')
  let k=W<265?(H<240?.455:.55):1
  c.drawImage(tower,round(W*.884-15*k),round(Y+4-120*k),round(31*k),round(122*k))
  c.clearRect(0,Y,W,H-Y)
 }
}
function engine(){
 const len=74
 const special=hero.hasAttribute('data-express')
 train=make(len*3+17,30)
 for(let j=0;j<3;j++){
  let x=j*len+4,w=len-2
  block(x-4,21,len+3,3,ink)
  for(let i of [5,11,w-12,w-6]){oval(x+i,26,3,3,ink);oval(x+i,26,1,1,'#5e5d60')}
  block(x+1,2,w-2,22,ink);block(x,4,w,19,ink);block(x+1,6,w-2,16,'#af2433')
  block(x+2,2,w-4,19,'#fc5439');block(x+2,3,w-4,3,'#ff9060')
  block(x+3,1,w-6,2,cream);block(x+8,0,13,1,ink)
  block(x+1,15,w-2,3,cream);block(x+2,21,w-4,2,'#b7352e');block(x+2,24,w-4,1,ink)
  for(let k=0;k<6;k++){
   let u=x+4+k*11,isDoor=(k==1||k==4)
   if(isDoor){block(u-1,5,11,18,'#ad2434');block(u,6,9,17,'#e13930')}
   block(u,6,9,8,ink);block(u+1,7,7,5,'#335674')
   block(u+1,7,7,1,'#8db3b8');line(u+6,7,u+3,11,'#7a9aa2')
   if(isDoor){block(u+4,6,1,17,'#902233');block(u+2,16,1,1,cream)}
   else if(rng()<.6){block(u+2,10,3,3,ink);block(u+3,9,2,1,ink)}
  }
  if(special){
   block(x+1,3,w-2,3,'#ffe17a');block(x+1,7,2,15,'#ffa526')
   block(x+1,14,w-2,7,'#ffbf29');block(x+3,15,w-5,2,'#ffed85')
   block(x+2,18,w-4,2,'#985229');block(x+2,20,w-4,1,'#fff0a6')
   for(let h=0;h<6;h++){
    const u=x+4+h*11
    if(h===1||h===4){block(u,14,9,9,'#f49a24');block(u+4,14,1,9,ink);continue}
    block(u+1,7,7,2,'#fff8d6')
    block(u+2,8,1,3,'#ebe3bb')
   }
  }
  if(j===2){
   x+=w-2
   for(let y=4;y<25;y++){let r=min(8,1+floor((y-3)*.65));block(x,y,r,1,ink);block(x,y,r-1,1,y<7?(special?sun:red):y<15?ink:y<19?cream:special?'#ff9d14':'#ce2c30')}
   block(x+5,19,2,2,'#ffff95');block(x+5,23,5,2,ink)
  }
 }
}
function bush(x,y,r){
 for(let j=0;j<14;j++){
  let px=x+rand(-r,r),py=y+rand(-r,r)*.58,rad=rand(r*.3,r*.71)
  oval(px,py,rad,rad,P[8])
  oval(px-1,py-2,rad-1,rad-1,one([P[9],P[10]]))
  oval(px-3,py-rad*.57,rad*.55,rad*.46,one([P[10],P[11]]))
  for(let k=0;k<14;k++)block(px+rand(-rad+2,1),py+rand(-rad,-1),2,1,P[11])
 }
}
function tree(x,y,s){
 block(x-3,y-s,7,s,P[8]);block(x+1,y-s,3,s,'#a85937')
 for(let k=0;k<9;k++){
  let dx=rand(-.56*s,.56*s),dy=rand(-.95*s,-.4*s)
  line(x,y-s*.24,x+dx,y+dy,P[8],3)
  bush(x+dx,y+dy,s*.25)
 }
}
function signpost(x,y){
 block(x-1,y-60,3,60,ink);block(x+1,y-57,1,54,'#416573')
 block(x-2,y-11,5,11,ink);block(x-3,y-2,7,2,ink);block(x-4,y-44,9,2,ink)
 tri(x,y-73,9,7,ink);block(x-1,y-75,3,5,ink);block(x,y-78,1,3,ink)
 for(let j=0;j<13;j++){
  let r=6-floor(j/4);block(x-r,y-67+j,2*r+1,1,ink);block(x-r+2,y-67+j,2*r-3,1,'#ffcf52')
 }
 block(x-2,y-65,3,10,cream);block(x-5,y-55,11,2,ink)
 block(x-1,y-75,2,1,'#7c6c67')
}
function foreground(){
 front=make()
 // Brick railway arches
 for(let x=-27;x<W+62;x+=56){
  for(let k=0;k<56;k++){
   let h=abs(k-28)>22?52:33-sqrt(max(0,23**2-(k-28)**2))
   block(x+k,R,1,h,'#68434a')
   block(x+k,R,1,h-3,'#ad614c')
   block(x+k,R+h-4,1,3,'#71434c')
  }
  for(let y=4;y<40;y+=3)for(let i=0;i<55;i+=6)if(y<26-sqrt(max(0,23**2-(i-28)**2)))block(x+i+(y%2)*2,R+y,5,2,one(['#955153','#c97456','#b36b56']))
 }
 block(0,R,W,4,'#f9bc74');block(0,R+2,W,3,'#422f43')
 // A second, finer rail fence in front of the train
 block(0,R-8,W,1,ink)
 for(let x=0;x<W;x+=6)block(x,R-8,1,9,ink)
 block(0,R-1,W,2,ink)
 for(let j=0;j<28;j++){let x=rand(0,W);bush(x,G+5,rand(7,14))}
 
 if(W>246){tree(5,G,94);tree(W-9,G,70);signpost(W*.105,G)}
 else {tree(-14,G,63);tree(W+22,G,62);signpost(W*.108,G)}
 for(let j=0;j<10;j++){
  let x=rand(0,W)
  if(abs(x-AX)>32)bush(x,G+1,rand(4,11))
 }
 block(0,G-1,W,H-G+3,P[8]);block(0,G+3,W,8,'#ce754c');block(0,G+3,W,1,'#ffb861')
 for(let i=0;i<W;i++)block(rand(0,W),G+rand(5,11),rand(1,4),1,one(['#8e463d','#ae603e','#ffb861']))
 block(0,G-3,W,6,P[10]);block(0,G-4,W,3,P[12])
 for(let x=0;x<W;x++){
  block(x,G-6+rand(0,2),1,3,one([P[11],P[12]]))
  block(x,G+1,1,rand(0,3),one([P[9],P[10]]))
  if(rng()<.09&&abs(x-AX)>23){
   const y=G-rand(8,17)
   block(x,y,1,G-y-5,P[10]);block(x-1,y,3,3,one([cream,sun,red]));dot(x,y+1,'#ce5a39')
  }
 }
}
const suit=[
 '        1111111         ',
 '      11133333111       ',
 '    111333333333111     ',
 '   11333333222222311    ',
 '   133333322222222211   ',
 '  1333322222222222221   ',
 '  1333222222222222221   ',
 '  13222222272222222211  ',
 '  12222222787727222221  ',
 '  12222227888887722221  ',
 '  12222788888888872221  ',
 '  12278888888888888721  ',
 '  12111111118811111111  ',
 '  11188888111118888811  ',
 ' 177186618188881868811  ',
 ' 187186618188881868811  ',
 '  1718888818881888881   ',
 '   177111188881111771   ',
 '    1aa7888888888aa1    ',
 '    1178888118888711    ',
 '      117788888771      ',
 '       1177777711       ',
 '      159944449951      ',
 '     15459999995451     ',
 '    1544599999544451    ',
 '   154445499954444451   ',
 '   154959599954595451   ',
 '  15549555995555944551  ',
 '  15449545555545944551  ',
 '  15449545595545944551  ',
 '  15449545195545944551  ',
 '  15559455595554955551  ',
 '   177944445444497771   ',
 '   188955555555598881   ',
 '    1194444544444911    ',
 '      111111111111      ',
 '      123331133321      ',
 '      122221122221      ',
 '      111111111111      ',
 '     13333311333331     ',
 '     11111111111111     '
]
// The little traveller shares the navy jacket and cream collar of the photograph.
for(let row=22;row<35;row++)suit[row]=suit[row].replaceAll('4','b').replaceAll('5','c').replaceAll('9','d')
for(let row=22;row<=33;row++){
 const w=row<26?2:1
 suit[row]=suit[row].slice(0,12-w)+'9'.repeat(2*w)+suit[row].slice(12+w)
}
const cat=['  1    1    ',' 15111151  1',' 15554551  1',' 15554551 15',' 16149161 11',' 15499951 15','  115511 15 ','  15995115  ',' 155999551  ',' 155999551  ',' 111111111  ']
const swatch={b:'#223658',c:'#314b72',d:'#52719e','1':'#262238','2':'#473447','3':'#75534d','4':'#ecb673','5':'#ffdb9c','6':'#282035','7':'#eb9663','8':'#ffd99e','9':'#fff8d7','a':'#ff7958'}
function sprite(shape,x,y,blink=false){
 shape.forEach((row,j)=>{for(let i=0;i<row.length;i++){const k=row[i];if(swatch[k])dot(x+i,y+j,blink&&k==='6'&&j===14?swatch[8]:swatch[k])}})
}
// Local surprises for each stop. The visitor can tap the sprite or its cat.
let moment=-100,detour=0
const wave=$('#rail-wave')
function translateWave(){
 const tag=say(route[stage].name)+' · '+say(route[stage].gift)
 wave.title=tag;wave.setAttribute('aria-label',tag)
 const next=say(route[(stage+1)%4].name)
 ride.setAttribute('aria-label',say(['下一站 · ','Next stop · '])+next)
 ride.querySelector('span').textContent=say(['下一站 · ','Next · '])+next
 land.dataset.place=route[stage].key
}
function surprise(){
 moment=elapsed
 detour=(detour+1)%4
 if(!moving&&sky)render(elapsed)
}
wave.addEventListener('click',surprise)
function sparkle(x,y,k,a=0){
 const len=abs(round(2*cos(a)))
 block(x-len,y,2*len+1,1,k);block(x,y-len,1,2*len+1,k)
 dot(x,y,cream)
}
function animateTown(t){
 if(stage===1){
  wheel(W*.138,Y-(W<265?25:42),min(37,W*.117),t)
  const k=W<265?(H<240?.455:.55):1,px=W*.884-1+wind,py=Y-61*k+4
  line(px,py,px+sin(t*.55)*5*k,py-cos(t*.55)*5*k,'#e34839')
 }
 if(stage===0){
  balloon(W*.09+4*cos(.61*t),Y-(W<265?45:96)+3*sin(.83*t),W<265?5:11)
  balloon(W*.88+3*sin(.63*t),Y-(W<265?37:79)+4*cos(.61*t),W<265?4:7)
  if(W>285)balloon(W*.22+6*sin(.42*t),Y-82+3*cos(t),5)
  let u=((W*.12+t*14)%(W+15))-10,v=Y-(W<275?12:16)
  block(u,v-7,10,5,'#30495b');block(u+1,v-6,7,3,'#ffde54');block(u+8,v-5,3,3,red)
  dot(u+2,v-2,ink);dot(u+8,v-2,ink)
 }else if(stage===1){
  const x=(.6*W+t*10)%(W+40)-34,y=Y+4
  block(x,y,36,3,ink);block(x+3,y-3,29,4,cream);block(x+6,y-6,16,4,red)
  for(let j=0;j<7;j++)block(x+5+j*4,y-2,2,2,ink)
  block(x-9,y+3,41,1,'#ffefe6');line(x+31,y+2,x+38,y-1,ink)
 }
 if(stage===2){
  let u=W*.15+7*sin(t*.85),v=Y-(W<275?47:84)+4*cos(t)
  line(u,v,u-9,v+19,'#af4445');line(u-9,v+19,u-6,v+26,'#af4445')
  for(let j=-6;j<7;j++)block(u-6+abs(j),v+j,13-2*abs(j),1,j<0?'#fff1a5':'#ee4833')
  line(u,v-7,u,v+7,'#753448');line(u-6,v,u+6,v,'#753448')
  for(let i=0;i<25;i++){
   const x=(i*53+7*t+5*sin(i+t))%W,y=(i*31+11*t)%H
   if(abs(.5-x/W)>.28||y>H*.51){block(x,y,2,1,'#ffdf45');dot(x+1,y-1,'#ffc127')}
  }
 }
 if(stage===3){
  let x=W*.5+sin(t*.18)*W*.13,y=Y+6+sin(t*2)
  for(let j=0;j<4;j++)block(x+j,y+j,28-j*2,1,'#2c2c56')
  oval(x+15,y-2,7,4,'#773e66');block(x+9,y-2,13,2,'#ffb865');block(x+6,y-11,1,11,'#383053')
  block(x+6,y-11,5,1,ink);block(x+9,y-10,3,4,'#ffe88d');line(x+24,y-4,x+33,y+2,ink)
  for(let i=0;i<42;i++){
   let x=(i*33+15)%W,y=Y-randFixed(i,103)
   if(midpoint(x)<.3&&sin(2*t+i)>.68)sparkle(x,y,i%3?cream:sun,t+i)
  }
 }
}
function randFixed(i,w){return (i*23%w)+7}
function playScene(t){
 const dt=moving?t-moment:moment>-90?.9:100
 if(dt>3.2)return
 c.save();c.globalAlpha=min(1,max(0,(3.2-dt)*1.8))
 const v=min(1,dt/2.6)
 if(stage===1){
  const fly=(u)=>[AX-(AX+25)*u+28*sin(2*twopi*u),AY-20-100*sin(u*2.1)-16*sin(twopi*u)+sin(4*twopi*u)*11]
  for(let j=1;j<50;j++){
   let r=v-j*.006
   if(r<0||j%4===0)continue
   const [x,y]=fly(r)
   dot(x,y,j%4===1?red:cream)
  }
  let [x,y]=fly(v)
  for(let i=0;i<20;i++){
   block(x+i,y-floor(i*.3),1,1+floor(i*.64),ink)
   if(i>4&&i<19)block(x+i,y-floor(i*.3)+1,1,floor(i*.64)-1,cream)
  }
  line(x,y,x+13,y,red);line(x+12,y,x+18,y+5,red)
 }else if(stage===0){
  for(let i=0;i<6;i++){
   const side=i%2===0?1:-1
   let x=(side<0?.17:.83)*W+sin(i*4+t)*W*.08,y=H-22+19*i-dt*96
   if(y<18||y>H+10)continue
   balloon(x,y,6+(i%3)*2)
  }
 }else if(stage===2){
  for(let i=0;i<110;i++){
   let x=(i*41+10*cos(i+dt)+W)%W,y=(i*31+36*dt+2*sin(i+dt))%H
   if(abs(x/W-.5)<.24&&y<H*.42)continue
   if(i%6===0)sparkle(x,y,sun,t+i)
   else block(x,y,1+i%2,1+i%2,i%2?'#fbd835':'#ff743a')
  }
 }else{
  for(let i=0;i<5;i++){
   const s=dt-.44*i,px=W*(i%2?.14:.87),py=H*(.44-.05*(i%3))
   if(s<0||s>1.45)continue
   const k=['#ffce2f','#fff9da','#f55562','#ffcf91','#ffe6d9'][(detour+i)%5]
   if(s<.22){block(px,Y-(Y-py)*s/.22,2,5,cream);continue}
   let u=(s-.22)/1.23
   for(let j=0;j<22;j++){
    let a=j*twopi/22,r=(14+12*(j%2))*(1-(1-u)**3),x=px+r*cos(a),y=py+r*sin(a)+u*u*22
    if(s<1.05||j%3===0){
     line(x,y,x-3*cos(a)*(1-u),y-3*sin(a),k)
     if(s<.99)dot(x,y,cream)
    }
   }
  }
 }
 c.restore()
}

function visitor(t){
 const x=AX,y=AY-bounce(t)
 const a=moving?t-moment:moment>-90?.45:10
 oval(x,AY,15,2,'#2c523d93')
 sprite(suit,x-12,y-40,t%3.68>3.51)
 let catX=x+14,catY=AY-10-sin(t*3)*.65
 if(a<2.5){catX-=round(44*sin(Math.PI*a/2.5));catY-=round(abs(sin(a*twopi*1.6))*10)}
 sprite(cat,catX,catY)
 if(a<2.5){block(catX+3,catY-7,5,3,red);dot(catX+5,catY-4,red);dot(catX+4,catY-8,red);dot(catX+6,catY-8,red)}
 if(jump&&t-jump<1.15){
  const h=round(AY-40-27*(t-jump))
  const heart=[' rr rr ','rrrrrrr','rrrrrrr',' rrrrr ','  rrr  ','   r   ']
  heart.forEach((row,j)=>{for(let i=0;i<7;i++)if(row[i]==='r')dot(x+11+i,h+j,'#ff4931')})
 }
}
function bounce(t){return jump&&t-jump<.46?round(10*sin((t-jump)/.46*Math.PI)):0}
function water(t){
 const k=['#3898a7','#388ab1','#bd6659','#625da2'][stage]
 const foam=['#83dfcd','#72cde6','#feac60','#e78ebb'][stage]
 const g=c.createLinearGradient(0,Y,0,H);g.addColorStop(0,foam);g.addColorStop(.47,k);g.addColorStop(1,P[9])
 block(0,Y,W,H-Y,g)
 for(let i=0;i<W*.54;i++){
  const x=(i*63.5+2*t+sin(i*t*.002)*3)%W
  const v=Y+1+(i*19)%76
  block(x,v,2+i%12,1,i%4?foam+'a8':i%8?cream+'ac':k+'9a')
 }
 for(let j=0;j<28;j++){
  const x=(stage===2?.21:stage===3?.23:.81)*W+12*sin(j*37+t)
  block(x,Y+j*2+2,5+7*cos(j*11)**2,1,stage>1?'#ffdf8fa9':'#fff6d6a3')
 }
}
function bird(x,y,v){
 let b=round(2*sin(v))||1
 line(x,y,x-3,y-b,ink);line(x,y,x+3,y-b,ink)
 dot(x-4,y-b,ink);dot(x+4,y-b,ink)
}
const view=$('#rail-view')
const sceneCtx=view.getContext('2d',{alpha:false})
function backdrop(){
 if(!W||!H)return
 const height=Math.round(Math.min(900,Math.max(540,land.offsetHeight*1.28)))
 view.height=height;view.width=round(height*W/H)
 const navH=round(height*$('#nav').offsetHeight/land.offsetHeight)
 const end=round(height*(land.offsetWidth<600?.88:.91))
 const hasArt=vista(sceneCtx,stage,view.width,height,navH,end,true)
 land.toggleAttribute('data-illustrated',hasArt)
}
function build(){
 if(!land.offsetHeight||!land.offsetWidth)return
 translateWave()
 seed=21311+stage
 P=palette[stage]
 const h=land.offsetHeight,w=land.offsetWidth
 H=w<640?262:h<500?240:278;W=round(H*w/h)
 screen.width=W;screen.height=H
 R=round(H*.883);Y=round(H*.767);G=H-10
 AX=round(W*(W<265?.61:.708));AY=G-5
 land.style.setProperty('--rx',(100*AX/W)+'%')
 land.style.setProperty('--ry',(100*(AY-51)/H)+'%')
 land.style.setProperty('--unit',h/H+'px')
 backdrop()
 if(!ready(stage)){skyline();village()}else sky=view
 engine();platform()
 prev=null
 render(elapsed)
}
function render(t){
 c=screen.getContext('2d');c.imageSmoothingEnabled=false
 c.clearRect(0,0,W,H)
 if(!ready(stage)){paste(sky);paste(clouds,-wind-(t*1.94)%W+1);water(t);paste(city,wind)}
 atmosphere(t)
 for(let i=0;i<5;i++){
  let x=W*.466+12*i+6*sin(t*.42+i)-wind
  let y=Y*.29+7*cos(i)+3*sin(t*.79)
  if(W<276){x=W*.11+i*5+5*sin(t*.3);y=Y*.76+6*sin(i)}
  bird(x,y,t*4+i)
 }
 block(0,R-3,W,2,ink)
 const u=th%1
 const k=W<265?.67:.825
 const x=round((u*(W+train.width*k)+W*.89)%(W+train.width*k)-train.width*k)
 locomotive(x,k,t)
 paste(front)
 if(stage===2){
  const x=round(W*.108),y=G-62
  for(const a of [-1,1]){block(x-10,y-7,21,2,ink);block(x+a*9,y-6,1,14,ink)
   oval(x+a*9,y-1,4,5,'#ad2833');oval(x+a*9-1,y-2,2,4,'#ff4935');block(x+a*9-2,y+3,5,1,sun);block(x+a*9,y+4,1,5,sun)}
 }
 if(stage===3){
  for(let i=0;i<15;i++){
   const x=(i*71+9*cos(i+t*.7)+W)%W,y=G-10-(i*27)%50+5*sin(i*.2+t)
   if(sin(t*2+i)>.15){oval(x,y,2,2,'#ffd76725');dot(x,y,'#ffec66')}
  }
 }
 playScene(t);visitor(t)
 if(prev){
  const phase=(t-slide)/.49
  if(phase>=1)prev=null
  else{const d=1-(1-phase)**3,edge=round(W*(1-d))
   c.save()
   c.beginPath();c.rect(0,0,edge,H);c.clip()
   paste(prev,edge-W)
   c.restore()
   block(edge-4,0,4,H,ink);block(edge,0,2,H,cream)
   for(let k=0;k<6;k++)block(edge+k*2,(11*k+round(phase*32))%H,1,H,ink+'42')}
 }
}
document.addEventListener('train:celebrate',()=>{
 if(!W||!hero.hasAttribute('data-express'))return
 const w=round((W<265?.67:.825)*train.width)
 // Roll the special into view immediately. Paused users get a stationary train.
 th=(1+(.54*W-.89*W+w*.5)/(W+w))%1
 prev=null
 surprise()
})
document.addEventListener('train:express',()=>{
 if(!W||!H)return
 const previousSeed=seed
 engine();seed=previousSeed
 render(elapsed)
})
const ride=$('#rail-ride'),still=$('#rail-still'),stops=[...hero.querySelectorAll('[data-stop]')],entries=[...hero.querySelectorAll('[data-door]')],pref=matchMedia('(prefers-reduced-motion:reduce)')
let paused=pref.matches||root.dataset.motion==='reduce',tm=0
function tick(ms){
 if(!moving)return
 if(ms-tm>=38){
  const dt=min((ms-(tm||ms))*.001,.08)
  tm=ms;elapsed+=dt;th+=dt*(.045+(jump?max(0,1.2-(elapsed-jump))*.26:0))
  wind+=.14*(before-wind)
  render(elapsed)
 }
 raf=requestAnimationFrame(tick)
}
function sync(){
 const active=(!root.hasAttribute('data-booth')||root.hasAttribute('data-boarding'))&&!!sky&&!paused&&!root.hasAttribute('data-review-hidden')&&!hero.hasAttribute('data-still')&&!document.hidden
 still.setAttribute('aria-pressed',String(paused))
 still.setAttribute('aria-label',paused?'播放动画 / Play animation':'暂停动画 / Pause animation')
 still.querySelector('path').setAttribute('d',paused?'M2 0l9 6-9 6Z':'M2 1h3v10H2zM7 1h3v10H7z')
 if(!active&&prev){prev=null;render(elapsed)}
 if(active===moving)return
 moving=active
 if(active){tm=0;raf=requestAnimationFrame(tick)}
 else cancelAnimationFrame(raf)
}
function station(i){
 if(i===stage){surprise();return}
 if(!W||!H)return
 const tmp=make();c.drawImage(view,0,0,W,H);paste(screen)
 stage=i;th=0;jump=elapsed;slide=elapsed;moment=-100
 const url=new URL(location.href);url.searchParams.set('city',route[i].key)
 history.replaceState(history.state,'',url)
 document.dispatchEvent(new CustomEvent('train:stop',{detail:i}))
 hero.style.setProperty('--trip',(100*i/3)+'%')
 stops.forEach((v,j)=>{v.setAttribute('aria-pressed',String(j===i));entries[j].hidden=j!==i})
 build()
 if(moving)prev=tmp
}
stops.forEach((b,i)=>{
 b.addEventListener('click',()=>station(i))
 b.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const next=(i+(e.key==='ArrowLeft'?3:1))%4;station(next);stops[next].focus()}
 })
})
ride.addEventListener('click',()=>station((stage+1)%4))
still.addEventListener('click',()=>{paused=!paused;sync()})
land.addEventListener('pointermove',e=>{if(!paused&&e.pointerType==='mouse')before=(e.clientX/innerWidth-.5)*6})
land.addEventListener('pointerleave',()=>{before=0})
const options={attributes:true,attributeFilter:['data-motion','data-booth','data-boarding','data-review-hidden','data-still']}
const guard=new MutationObserver(changes=>{
 if(changes.some(e=>e.attributeName==='data-motion'))paused=pref.matches||root.dataset.motion==='reduce'
 sync()
})
guard.observe(hero,options);guard.observe(root,options)
pref.addEventListener('change',()=>{paused=pref.matches||root.dataset.motion==='reduce';sync()})
document.addEventListener('visibilitychange',sync)
new ResizeObserver(()=>{build();sync()}).observe(land)
new MutationObserver(()=>requestAnimationFrame(translateWave)).observe(root,{attributes:true,attributeFilter:['lang']})
build();sync()
atlasesReady.forEach((promise,i)=>promise.then(()=>{
 miniatures.clear()
 if((stage>>1)===i&&ready(stage)){
  backdrop();sky=view
  if(W)render(elapsed)
 }
}))
const first=route.findIndex(a=>a.key===new URL(location.href).searchParams.get('city'))
if(first>0){station(first);prev=null;jump=0}
let touch=null
land.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
land.addEventListener('touchend',e=>{
 if(!touch)return
 const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
 if(abs(dx)>max(36,abs(dy)*1.6))station((stage+(dx<0?1:3))%4)
 touch=null
},{passive:true})
document.addEventListener('train:visit',e=>{const i=e.detail;if(Number.isInteger(i)&&i>=0&&i<4)station(i)})

// Paint souvenirs from the live scene renderer without changing the active
// viewport, clock, station, URL or video memory allocated to the main scene.
const miniatures=new Map()
export function panorama(stop,full=false){
 const id=stop+'-'+full
 if(miniatures.has(id))return miniatures.get(id)
 const restore={c,seed,W,H,R,Y,G,AX,AY,stage,P,front,city,sky,clouds,train,wind}
 try{
  W=440;H=224;R=194;Y=157;G=H-10;AX=315;AY=G-5;wind=0;stage=stop;P=palette[stage];seed=21311+stage
  const art=make(W,full?H:176)
  const ctx=art.getContext('2d')
  if(!vista(ctx,stop,W,art.height)){
   skyline();village();c=ctx;paste(sky);paste(clouds,-W*.04);water(3);paste(city);animateTown(3)
  }
  if(full){engine();platform();c=ctx;c.imageSmoothingEnabled=false;locomotive(W*.213,.82,2);paste(front);sprite(suit,AX-12,AY-40);sprite(cat,AX+14,AY-10)}
  miniatures.set(id,art);return art
 }finally{
  ;({c,seed,W,H,R,Y,G,AX,AY,stage,P,front,city,sky,clouds,train,wind}=restore)
 }
}
export function drawCat(ctx,x,y){
 const old=c
 try{c=ctx;sprite(cat,round(x),round(y))}finally{c=old}
}

// A hand-placed foreground at a second pixel scale. All changing shapes are
// vector-free sprites and particles, separate from the static city plates.
function platform(){
 front=make()
 const narrow=W<265
 const [rim,timber,brick,deep,shadow,glint]=[
  ['#ffe696','#e98c43','#b54f39','#753e4a','#273551','#fda76c'],
  ['#ffdfa8','#c67b53','#9b4d40','#693844','#282e48','#f6b574'],
  ['#ffd787','#c64f2b','#9c3034','#712543','#241e44','#ffa457'],
  ['#ffc88e','#985a79','#654467','#493456','#221d4c','#fc9b87']
 ][stage]
 // Recessed arches and highlights from the light above the river.
 const span=narrow?42:56
 for(let x=-span/3;x<W;x+=span){
  for(let n=0;n<span;n++){
   const h=round(24-sqrt(max(0,(span*.428)**2-(n-span*.5)**2))*.865)
   block(x+n,R,1,h+3,shadow);block(x+n,R,1,h,deep)
   block(x+n,R,1,h-2,brick);dot(x+n,R+h-1,glint)
   if(n%7===0)block(x+n,R+4,1,max(0,h-5),deep)
  }
  for(let n=0;n<6;n++)block(x-5+n,R+11+n,11-2*n,1,n%2?deep:timber)
 }
 block(0,R,W,2,shadow);block(0,R+2,W,1,rim);block(0,R+3,W,2,deep)
 block(0,R-2,W,2,shadow);block(0,R-6,W,1,shadow)
 for(let x=0;x<W;x+=6)block(x,R-6,1,5,shadow)
 for(let x=0;x<W;x+=38){block(x,R-7,2,8,shadow);block(x,R-8,2,1,glint)}
 // A footpath in front of the railway, flower beds, benches and lit poles.
 for(let i=0;i<36;i++)bush(rand(0,W),G+2,rand(6,10))
 for(let i=0;i<2;i++){
  let x=i?W+6:-4
  const h=narrow?36:stage===2?57:50
  block(x-2,G-h,4,h,deep)
  for(let j=0;j<9;j++)bush(x+(i?-1:1)*rand(0,9),G-rand(8,h),rand(7,narrow?12:19))
 }
 if(!narrow){signpost(W*.049,G);signpost(W*.942,G)}
 else signpost(W*.079,G)
 for(let x=0;x<W;x++){
  const y=G-rand(2,7)
  block(x,y,1,6,one([P[10],P[11],P[12]]))
  if(x%4===0&&abs(x-AX)>22){
   const dy=rand(3,10)
   block(x,y-dy,1,dy+2,P[9]);block(x-1,y-dy-1,3,2,one([cream,sun,red,'#ffad68']));dot(x,y-dy-2,cream)
  }
 }
 block(0,G-2,W,1,rim);block(0,G-1,W,11,shadow);block(0,G,W,3,timber);block(0,G+3,W,3,deep)
 for(let i=0;i<W/4;i++){
  const z=rand(0,W)
  block(z,G,rand(1,6),1,glint);block(z,G+4,rand(2,5),1,brick)
 }
 for(let i=0;i<W;i+=12)block(i,G-3,9,1,rim)
}
function locomotive(x,k,t){
 const w=round(k*train.width),h=round(k*train.height),y=R-h-1
 c.drawImage(train,round(x),round(y),w,h)
 if(hero.hasAttribute('data-express')){
  for(let j=0;j<8;j++){
   const a=(j/8+t*.47)%1
   sparkle(x+round(a*w),y-4+sin(j*2+t*3)*3,sun,t+j)
  }
 }
 if(stage>0){
  for(let j=0;j<3;j++)for(let i=0;i<6;i++){
   let u=x+round((j*74+9+i*11)*k)
   if(stage===3||((i*7+j)%3===1)){
    block(u,y+round(k*7),round(7*k),round(5*k),stage===3?'#ffca76':'#fed484ad')
    block(u+1,y+round(k*7),round(6*k),1,cream)
    if((j+i)%2===1)block(u+1,y+round(k*10),2,round(3*k),ink)
   }
  }
 }
 if(stage>=2){
  for(let i=0;i<13;i++)block(x+w-4+i,y+round(20*k)-floor(i/3),1,1+floor(2*i/3),'#fff4a876')
 }
 for(let i=0;i<3;i++)block(x+w-6+round(2*sin(t+i)),R-4+i,1,1,cream)
}
function atmosphere(t){
 const small=W<265
 const sx=small?.915:.56
 if(stage===0){
  balloon(W*sx+5*sin(.28*t)-wind,H*(small?.523:.266)+4*sin(.6*t),small?6:10)
  balloon(W*(small?.112:.615)+4*cos(.21*t)-wind*.7,H*(small?.49:.18)+2*sin(.76*t),small?3:5)
  if(!small)balloon(W*.9+3*sin(.2*t)+wind,H*.247+3*sin(.49*t),7)
 }
 if(stage===1){
  const x=round((t*9+W*.55)%(W+66))-18,y=round(H*(small?.272:.2)+6*sin(.42*t))
  for(let d=0;d<13;d++)block(x-10-d*2,y+3,1,1,'#fffbcb84')
  block(x-8,y+1,15,3,ink);block(x-6,y,11,2,cream);block(x+3,y,4,1,red)
  for(let j=0;j<5;j++)block(x-j-1,y+3+j,4,1,j===4?ink:'#e74e39')
  block(x-8,y-2,2,4,'#e74928')
  for(let i=0;i<6;i++){const x=W*.28+i*3+6*sin(t*.22),y=H*.632+2*sin(2*i);if(sin(i+2*t)>.14)dot(x,y,cream)}
 }
 if(stage===2){
  const u=W*(small?.16:.57)+7*sin(t*.6)-wind,v=H*(small?.38:.31)+3*sin(t*.81)
  let prev=[u,v]
  for(let j=1;j<=19;j++){
   const point=[u-.56*j+3*sin(.32*j-t*2),v+1.45*j]
   line(...prev,...point,'#8d3047');prev=point
   if(j===8||j===16)block(point[0]-1,point[1]-1,4,2,'#ffcb34')
  }
  for(let j=-6;j<7;j++)block(u-6+abs(j),v+j,13-2*abs(j),1,j<0?'#fff1a5':'#ee4833')
  line(u,v-7,u,v+7,'#753448');line(u-6,v,u+6,v,'#753448')
  for(let i=0;i<28;i++){
   const x=(i*53+6*t+6*sin(i+t))%W,y=(i*31+9*t)%H
   if(x>W*.45||y>H*.7){block(x,y,2,1,'#fff386');dot(x+1,y-1,'#fa8415')}
  }
 }
 if(stage===3){
  for(let j=0;j<36;j++){
   let x=(j*73+31)%W,y=H*.09+(j*23)%round(H*.385)
   if(sin(t*1.43+j)>.8)sparkle(x,y,j%4?cream:sun,t+j)
  }
  const f=(t+1)%10
  if(f<1.8){
   const x=W*.82-53*f,y=H*.1+21*f
   line(x,y,x+9,y-4,'#fff4c690');line(x+9,y-4,x+15,y-7,'#fff4c641');dot(x,y,cream)
  }
 }
 // Glitter is driven by a moving light source, never by stretching pixels of the print.
 for(let i=0;i<60;i++){
  let x=W*(stage===0?.44:.08)+.8*sin(t+i)+(i*23)%(W*(stage===0?.1:.83)),y=H*.799+4*cos(i*17)
  if(sin(t*2.2+i*.9)>.72)block(x,y,i%4+1,1,stage===3?'#ffe69fb3':'#fffad7a0')
 }
}
