// All town art is drawn on the same integer grid. The little souvenirs use
// this exact painter, independently of the active camera and its animation.
export const route=[
 {key:'bristol',name:['布里斯托','Bristol'],code:'BRI',id:'taste',label:['偏爱实验室','TasteRoom'],place:['克利夫顿吊桥','Clifton Suspension Bridge'],gift:['晨风','First flight'],tint:'#ff8458',sky:['#6dc9eb','#b1ece1','#ffebb3','#8cc6bd','#559f97','#387889','#ffc98d','#ec6752','#18495a','#176c69','#329565','#81c951','#cbed73']},
 {key:'london',name:['伦敦','London'],code:'LDN',id:'trust',label:['Eval Lab','Eval Lab'],place:['泰晤士河','The Thames'],gift:['纸飞机','Folded wings'],tint:'#55c6ea',sky:['#76b4f7','#a7e4fd','#fff5c6','#98c5d4','#689cb9','#346987','#f7b07d','#e55850','#133d52','#165b68','#228069','#54b670','#c0e766']},
 {key:'beijing',name:['北京','Beijing'],code:'BJS',id:'next-screen',label:['下一屏','The Next Six'],place:['天坛祈年殿','Temple of Heaven'],gift:['银杏雨','Golden ginkgo'],tint:'#f9bd48',sky:['#ff9f79','#ffc783','#ffedaa','#e9a287','#c87364','#904966','#ffc86a','#ce3e32','#512c43','#873845','#c45435','#f09230','#ffcd4a']},
 {key:'hangzhou',name:['杭州','Hangzhou'],code:'HGH',id:'bundles',label:['Bundle Lab','Bundle Lab'],place:['西湖雷峰塔','West Lake'],gift:['湖上烟花','Lake lights'],tint:'#c4acff',sky:['#7779d1','#cba5e0','#ffb783','#b284be','#7969a4','#454877','#f89d90','#ab5269','#1f274d','#333d6a','#386074','#578678','#99cfa3']}
]
export const say=pair=>pair[document.documentElement.lang==='en'?1:0]
const {floor,round,max,min,sin,cos,abs,sqrt,PI}=Math
const ink='#172d43',sun='#ffd056',milk='#fff9d7'
export function landscape(ctx,station,W,H,Y){
 const p=route[station].sky
 let seed=987868+station
 const int=(a,b)=>a+floor(((seed=seed*16807%2147483647)/2147483647)*(b-a+1)),pick=a=>a[int(0,a.length-1)]
 const b=(x,y,w,h,k)=>{if(w<=0||h<=0)return;ctx.fillStyle=k;ctx.fillRect(round(x),round(y),max(1,round(w)),max(1,round(h)))}
 function line(x,y,u,v,k,h=1){const d=Math.ceil(max(1,abs(u-x),abs(v-y)));for(let i=0;i<=d;i++)b(x+(u-x)*i/d,y+(v-y)*i/d,1,h,k)}
 function oval(x,y,r,s,k){for(let j=-s;j<=s;j++){let dx=round(sqrt(1-j*j/(s+.2)**2)*r);b(x-dx,y+j,2*dx+1,1,k)}}
 const small=W<275,center=x=>min(1,abs(x/W-.5)*3),limit=small?31:57
 const hills=(i,k,base,amp)=>{
  let jitter=0
  for(let x=0;x<W;x++){
   jitter=jitter*.92+int(-1,1)*.65
   let d=sin(x*.022+i*2)+.35*sin(.063*x+i)+.18*cos(.127*x+i)
   let h=round((base+amp*d)*(.45+.55*center(x))+jitter)
   b(x,Y-h,1,h,k)
   if(i===1&&int(1,8)===2)b(x,Y-h-2,1,2,k)
  }
 }
 function tuft(x,y,r,s,k,hi){
  for(let j=0;j<4;j++){
   const a=x+int(-r,r),z=y+int(-s,0)
   oval(a,z,r,s,k);oval(a-1,z-1,r-1,s-1,hi)
  }
 }
 function rows(left,right,base,scale=1){
  for(let x=left;x<right-2;){
   let w=int(8,14),h=int(10,20)
   const fill=pick(['#ffcc94','#fff2ba','#8fceb8','#fff5cc','#ff986e','#ea817a','#f7a778','#bfcde7'])
   let y=base-round(h*scale)-round((right-x)*.027)
   b(x,y,w,base-y+2,'#465271');b(x,y+1,w-2,base-y-1,fill)
   b(x-1,y-1,w+1,2,'#464064');b(x,y-2,w-1,1,'#ffecaa');b(x+w-4,y-5,2,4,'#984852')
   for(let i=1;i<w-3;i+=4)for(let j=y+3;j<base-2;j+=5){b(x+i,j,2,3,'#4d5064');b(x+i,j,2,1,'#f9efe1')}
   b(x+2,base-3,3,4,'#2c4362');x+=w
  }
 }
 function clifton(){
  hills(1,'#94cfc0',38,10);hills(2,'#63b39e',22,9)
  let r=small?6:10,left=round(W*.185),right=round(W*.815),deck=Y-(small?12:16),top=deck-(small?23:42)
  // Avon gorge, with warm limestone strata visible through the trees.
  for(const side of [-1,1]){
   const edge=side<0?left:right
   for(let i=-r-4;i<W*.235;i++){
    const x=edge+i*side,h=(i<1?int(0,4):int(3,9))+(Y-deck)-6
    b(x,Y-h,1,h,'#506073')
    b(x,Y-h,1,min(h,int(6,21)),'#bc8270')
    if(i%4===0)b(x,Y-h,1,h*.67,'#efaa70')
   }
   for(let i=0;i<18;i++)tuft(edge+side*int(-r,W*.19),deck-1,4,4,p[8],pick([p[9],p[10]]))
  }
  rows(-12,W*.145,deck-3,small?.55:1);rows(W*.855,W+8,deck-4,small?.6:1)
  for(const x of [left,right]){
   b(x-r-2,deck-4,r*2+5,8,'#574359');b(x-r-2,deck-4,r*2+1,4,'#ba7562')
   b(x-r,top,r*2+1,deck-top,'#614c60')
   b(x-r+1,top+2,r*2-4,deck-top-2,'#f1b476')
   for(let i=top+5;i<deck;i+=3){b(x-r+2,i,2*r-5,1,'#d49364');b(x+r-3,i,3,1,'#956463')}
   const a=round(r*.46)
   for(let i=-a;i<=a;i++){
    let h=round(top+7+a-sqrt(max(0,a*a-i*i)))
    b(x+i,h,1,deck-h,'#694651');if(i>-a+1)b(x+i,h+2,1,deck-h-2,p[3])
   }
   b(x-r-2,top-3,2*r+5,4,'#674252');b(x-r-1,top-3,2*r+2,2,'#ffdb8c')
   b(x-r,top-6,2*r,3,'#946058');b(x-r,top-6,2*r-3,1,'#ffda94')
  }
  for(let x=0;x<W;x++){
   const t=(x-left)/(right-left),sag=small?13:35
   const y=top-1+(t<0?-t*100:t>1?(t-1)*100:sag*4*t*(1-t))
   if(x%5===0)b(x,y,1,deck-y,'#5e5867')
   b(x,y,1,2,'#3b485f');b(x,y+3,1,1,'#81705f')
  }
  b(0,deck-1,W,6,'#39445a');b(0,deck,W,1,milk)
  for(let i=0;i<W;i+=4)b(i,deck-3,1,3,'#473f5b')
  b(0,deck-3,W,1,'#473f5b')
  for(let x=0;x<W;x+=20)if(x<left||x>right)b(x,deck+2,3,17,'#4b4955')
  for(let i=0;i<42;i++){
   const d=i%2?1:-1,x=(d<0?left:right)+d*int(-r-8,W*.19)
   tuft(x,Y-3,4,int(2,6),p[8],pick([p[10],p[9],p[11]]))
  }
 }
 function westminster(){
  for(let layer=0;layer<2;layer++)for(let x=-1;x<W;){
   let w=int(7,17),h=round((int(10,30)+limit*.53*center(x))*(.5+.5*center(x)))-layer*6
   b(x,Y-h,w,h,p[3+layer]);if(int(1,3)===1)b(x+2,Y-h-4,2,4,p[3+layer])
   for(let i=2;i<w-1;i+=3)for(let j=Y-h+2;j<Y;j+=4)if(int(0,5)<4)b(x+i,j,1,2,layer?'#bfd4d0':'#d2e4dd')
   x+=w+1
  }
  rows(-4,W*.29,Y-3,.72)
  let x0=round(W*.68)
  b(x0,Y-20,W-x0,19,'#86404b');b(x0,Y-16,W-x0,15,'#e09a5b')
  for(let x=x0;x<W;x+=6){
   b(x,Y-24,2,23,'#98504a');b(x,Y-23,1,19,'#ffcc70')
   b(x+2,Y-16,3,10,'#90444c');b(x+3,Y-15,1,9,'#ffcb70')
   if((x-x0)%24===0){
    b(x,Y-32,7,31,'#713b4a');b(x+1,Y-31,4,30,'#f4b360')
    b(x+2,Y-29,2,10,'#7e3a48')
    for(let s of [0,6])b(x+s,Y-37,1,8,'#66394a')
   }
  }
  b(0,Y-4,W,4,p[8]);b(0,Y-6,W,2,'#518284')
  for(let x=0;x<W;x+=16)b(x,Y-8,2,7,p[8])
 }
 function roof(x,y,r,d,slate,shade,edge){
  // Curved, flared corners and alternating ceramic tile highlights.
  for(let i=-r;i<=r;i++){
   const v=abs(i)/r,curve=round(d*(.7*Math.pow(v,.61)+.3*Math.pow(v,1.6)))
   const rim=y+d-round(5*Math.pow(v,5))
   const top=min(y+curve-3,rim-1)
   b(x+i,top,1,rim-top+3,shade)
   b(x+i,top,1,rim-top,i%4===0?edge:slate)
   b(x+i,rim-1,1,1,edge)
   if(i%3===0)b(x+i,rim+1,1,1,sun)
  }
  for(let s of [-1,1]){b(x+s*r,y+d-8,1,5,shade);b(x+s*r,y+d-8,1,1,milk)}
 }
 function watchTower(x,y){
  b(x-6,y-10,13,12,'#8f4655');b(x-5,y-9,8,9,'#fbac67')
  for(let j=-6;j<7;j+=3)b(x+j,y-12,2,3,'#944553')
  b(x-2,y-6,3,6,'#95394a')
  roof(x,y-16,8,6,'#6f3b54','#553955','#e57448')
 }
 function beijing(){
  hills(0,p[3],38,16);hills(1,p[4],26,14)
  const peak=x=>round(Y-10-(small?14:26)*(.7+.4*cos(11*x/W)+.22*sin(.078*x))*(.42+.58*center(x)))
  for(let x=0;x<W;x++){
   const y=peak(x)
   b(x,y,1,Y-y,'#ac4a43');b(x,y,1,2,'#ffbb62')
   if(x%4<2)b(x,y-2,1,2,'#a44649')
  }
  for(let x=3;x<W*.62;x+=small?32:56)watchTower(x,peak(x)+2)
  hills(2,'#933c44',10,5)
  for(let i=0;i<W;i+=4)tuft(i,Y-6,4,int(2,7),'#ae4040',pick(['#ed6b32','#ffaf33','#e64c2f']))
  b(0,Y-9,W,9,'#b22d36');b(0,Y-12,W,3,'#75313c');b(0,Y-13,W,1,'#ffd576')
  for(let x=0;x<W;x+=13){b(x,Y-15,2,3,'#e88736');b(x,Y-4,5,4,'#7c3546')}
  // Three blue roofs, gold finial, marble terraces, vermilion colonnade.
  const x=round(W*.835),k=small?.49:1
  for(let i=0;i<3;i++){
   const r=round((31+6*i)*k),y=Y-14+5*i
   b(x-r,y,2*r,5,'#874359');b(x-r,y,2*r-6,2,'#ffd18d')
   for(let u=-r;u<r;u+=4)b(x+u,y-2,1,3,'#ffefb3')
  }
  let y=Y-14
  for(let i=0;i<3;i++){
   const r=round((28-i*5)*k),h=round((i?11:16)*k),d=round((i===2?24:13)*k)
   b(x-r,y-h,r*2,h,'#9e2538');b(x-r+1,y-h,r*1.34,h,'#e24a32')
   for(let z=x-r+2;z<x+r-3;z+=4){b(z,y-h+1,3,h-2,'#502849');b(z,y-h+1,2,h-3,'#ffb558')}
   b(x-r,y-h+1,2*r,2,'#186072')
   roof(x,y-h-d-1,r+round(10*k),d,'#23638b','#2a294f','#5195a2')
   y-=h+d-1
  }
  b(x-1,y-13,3,13,'#743346');b(x,y-14,1,11,'#ffd048')
  oval(x,y-8,3,3,'#a65344');oval(x-1,y-9,2,2,'#ffec6f')
  for(let g of [0,1]){let x0=W*(.1+g*.11);b(x0-13,Y-11,27,10,'#c23f2c');roof(x0,Y-21,18,8,'#d9751f','#8d3142','#ffc338')}
 }
 function lake(){
  hills(0,p[3],48,11);hills(1,p[4],31,12);hills(2,p[5],15,10)
  let x=round(W*.848),y=Y-(small?2:9)
  for(let i=0;i<5;i++){
   let r=round((20-i*2.2)*(small?.7:1)),h=small?4:11
   b(x-r,y-h,r*2,h,'#943e5d')
   for(let j=-r+1;j<r-1;j+=3)b(x+j,y-h+1,2,h-2,j<r-4?'#ffcd71':'#f57369')
   b(x-r-2,y-1,2*r+4,2,'#47294f')
   roof(x,y-h-(small?7:9),r+7,small?6:8,'#513867','#2b2c55','#bb6683')
   y-=h+(small?5:7)
  }
  if(small)y+=6
  b(x-1,y-18,3,18,'#4a315d');b(x,y-20,1,19,'#ffcc79')
  for(let i=0;i<5;i++)b(x-3+i*.4,y-i*3-3,6-i,1,'#54335f')
  b(x-1,y-21,3,3,milk)
  for(let i=0;i<W;i+=4)if(i<.17*W||i>.71*W)tuft(i,Y-3,4,int(3,8),p[8],pick([p[5],p[9]]))
  const a=round(W*.31),r=round(min(28,W*.094))
  for(let i=-r*2;i<=r*2;i++){
   const y=Y-round(r*.93*cos(i/r*.77)**2)-3
   let arch=abs(i)<r?round(.71*sqrt(max(0,r*r-i*i))):0
   b(a+i,y,1,Y-y-arch,'#4d3765')
   if(i%4===0)b(a+i,y-4,1,4,'#723b68')
   b(a+i,y-4,1,1,'#ffb779');b(a+i,y,1,1,'#f29281')
  }
  for(let i=0;i<7;i++){
   const x=W*(.055+i*.145)
   if(x>a-2*r&&x<a+2*r)continue
   b(x,Y-9,1,9,p[8]);b(x-1,Y-10,3,4,'#ffa15d');dotlight(x,Y-10)
  }
 }
 const dotlight=(x,y)=>b(x,y,1,2,milk)
 ;[clifton,westminster,beijing,lake][station]()
 ctx.clearRect(0,Y,W,H-Y)
}
