// Painted on a 304 x 135 pixel grid. The skyline, river balustrade,
// platform and train each have their own plane. The runner is articulated.
const INK='#151b36',IVORY='#fff8df',GOLD='#ffd740',MAC='#ff9952'
const trains=[
 ['#bb3030','#ff673d','#ffb664','#26638a','#a5e3ed','#ffbb36'],
 ['#144d8c','#2574ab','#85d0dd','#173955','#ffebba','#e93435'],
 ['#ae1d2b','#dc413b','#ffac49','#39284a','#ffd989','#8ae4cb'],
 ['#08616d','#22879a','#ffbd50','#29345d','#fedbaa','#fe697c']
]
const feet=[[0,2,0,0],[1,1,0,1],[2,-1,1,0],[-1,0,0,0],[-2,1,0,1],[0,1,1,1]]
const speeds=[84,88,92,96]
export const speedFor=i=>speeds[i]
export const early=53, late=22
export function platformRenderer(canvas,skyline,station,index){
 const c=canvas.getContext('2d'),[low,bright,shine,glass,glow,scarf]=trains[index]
 const {round,sin,cos,min,max,PI,floor}=Math
 c.imageSmoothingEnabled=false
 const block=(x,y,w,h,ink)=>{if(w<=0||h<=0)return;c.fillStyle=ink;c.fillRect(round(x),round(y),round(w),round(h))}
 const mark=(x,y,k)=>block(x,y,1,1,k)
 function cross(x,y,r,color){
  block(x-r,y,2*r+1,1,color);block(x,y-r,1,2*r+1,color)
  if(r>2)block(x-1,y-1,3,3,color)
 }
 function track(x,colour){
  block(x,84,2,26,INK);block(x,79,4,7,INK);block(x-2,72,7,8,INK)
  block(x-1,73,5,6,colour);block(x,74,3,4,IVORY);block(x-3,71,9,2,INK)
  block(x-1,69,5,2,INK);block(x+1,67,1,3,INK);block(x-2,86,6,2,INK)
  block(x-1,103,4,7,INK)
 }
 function planters(x,sky){
  for(let j=0;j<9;j++){
   const xx=x+j*4,y=109-((j*27+2)%7)
   block(xx-2,y-2,6,8,sky[9]);block(xx-3,y+1,6,5,sky[10])
   block(xx-1,y-1,4,2,sky[11]);block(xx,y-2,2,1,sky[12])
   if(j%3!==1){block(xx-1,y,3,2,j%3?'#ffede1':'#ff6354');mark(xx,y,GOLD)}
  }
  block(x-3,109,42,5,INK);block(x-2,110,39,3,low);block(x-2,110,39,1,shine)
 }
 function railScene(g){
  const sky=station.sky
  // Fixed-size crop of the atlas. The camera never stretches the image.
  const offset=round(g.x*.09+[85,86,82,80][index])
  c.drawImage(skyline,offset,42,304,112,0,0,304,112)
  for(let n=0;n<17;n++){
   const x=(n*31-g.clock*(index===3?2:8)+632)%316-5
   const y=index===3?20+((n*31)%74)+sin(g.clock*1.9+n)*2:(n*15+g.clock*(index===2?10:6))%97
   if(index===2){
    block(x,y,2+round(sin(g.clock*5+n)),2,n%2?GOLD:'#ff9f4b');mark(x+1,y+2,'#bd422d')
   }else if(!index||index===1){
    if(n<11){block(x,y,1+round(cos(g.clock*3+n)*.65),1,n%2?'#fff8ddcc':'#ffcfa0cc')}
   }else if(cos(g.clock*3+n)>.35)cross(x,y,n%3===0?2:0,'#fff7cf')
  }
  block(0,98,304,2,INK);block(0,97,304,1,sky[6]);block(0,108,304,2,INK)
  for(let x=-(round(g.x*.67)%15);x<304;x+=15){
   block(x,99,1,10,INK);block(x+2,99,1,10,sky[8]);block(x,99,3,3,INK)
  }
  for(let n=0;n<7;n++){
   const x=n*144+14-g.x*.69
   if(x<-72||x>309)continue
   track(x,index>1?'#ffd169':'#ffa866');planters(x+19,sky)
  }
  block(0,110,304,25,INK);block(0,111,304,2,'#ffc872')
  block(0,114,304,13,sky[8])
  for(let x=-(round(g.x)%18);x<304;x+=18){
   block(x,114,17,3,sky[5]);block(x+1,114,15,1,sky[6])
   block(x,118,16,1,sky[5]);block(x-6,120,16,5,sky[5]);block(x-5,120,14,1,sky[7])
   block(x+2,122,4,1,sky[8]);block(x+2,128,14,2,'#9e6852');block(x+2,128,14,1,'#f6c25f')
  }
  block(0,129,304,2,INK);block(0,131,304,1,'#e89665');block(0,132,304,1,'#754057')
 }
 function cabin(x,n){
  block(x+4,60,26,21,INK);block(x+6,62,22,16,glass)
  block(x+7,63,20,12,glow);block(x+6,63,22,2,shine)
  for(let d=0;d<4;d++)block(x+9+d*2,71-d*2,4,2,'#ffffff60')
  if(n%3!==0){
   const delta=n%2?10:21
   block(x+delta,68,5,6,glass);block(x+delta-1,69,7,3,glass);block(x+delta-2,74,9,4,glass)
  }
  block(x+15,61,2,17,INK);block(x+4,77,26,2,INK)
 }
 function locomotive(end,g){
  const x=round(end)
  if(x>308)return
  block(x+8,44,277,63,INK);block(x+3,48,276,60,INK);block(x,53,277,54,INK)
  block(x+5,49,270,54,low);block(x+11,46,266,2,bright);block(x+2,54,270,45,bright)
  block(x+5,50,263,3,shine);block(x+2,56,277,1,low);block(x+2,83,277,5,IVORY)
  block(x+2,89,277,2,shine);block(x+2,98,273,4,low);block(x+2,104,271,2,glass)
  for(let j=0;j<9;j++)block(x+6+j*33,100,17,1,bright)
  for(let a=x+6;a<300;a+=36){
   block(a+5,104,16,7,INK);block(a+7,106,12,3,'#77475a');block(a+10,107,6,2,IVORY)
  }
  block(x+3,59,14,22,INK);block(x+5,61,10,15,glass)
  block(x+5,61,10,5,glow);block(x+5,66,4,3,glow)
  block(x+1,91,6,6,INK);block(x+1,92,5,4,GOLD);block(x+1,93,3,2,IVORY)
  for(let n=0;n<7;n++)cabin(x+50+n*32,n)
  for(let j=0;j<4;j++){block(x+56+j*59,43,29,2,INK);block(x+59+j*59,41,23,3,INK);block(x+60+j*59,42,21,1,shine)}
  // One illuminated open door, coming to rest around the waiting cat.
  const a=x+20
  block(a-1,55,33,51,INK);block(a+1,57,29,45,glass)
  block(a+3,59,25,41,glow);block(a+4,59,23,15,IVORY);block(a+4,78,23,22,'#a15a58')
  block(a+2,100,27,2,GOLD);block(a+1,105,29,2,IVORY);block(a,109,31,1,INK)
  block(a+5,48,22,7,INK);block(a+6,49,20,1,glass)
  for(let k=0;k<5;k++)block(a+7+k*4,50,2,3,k<g.coins?GOLD:shine)
 }
 function suitcase(n,x){
  x=round(x)
  const tint=n===1?bright:'#cc502d'
  block(x+3,94,9,5,INK);block(x+5,95,5,3,IVORY);block(x-1,97,17,14,INK)
  block(x,98,15,11,tint);block(x+1,98,13,2,n===1?shine:'#ff955d')
  block(x,103,15,1,INK);block(x,108,15,1,'#6a293c')
  for(const k of [2,11]){block(x+k,98,2,11,GOLD);block(x+k-1,102,4,3,INK);block(x+k,103,2,1,IVORY);block(x+k,111,2,2,INK)}
  block(x+5,100,4,2,'#ffeac6')
 }
 function token(x,clock){
  const y=round(66+sin(clock*4)*1.8)
  block(x-2,y,19,12,INK);block(x-1,y+1,17,10,'#ff9423');block(x-1,y+1,17,8,GOLD)
  block(x,y+1,15,2,IVORY);mark(x+10,y+2,'#bc5520')
  for(let i=2;i<10;i+=2)mark(x+10,y+i,'#ba461f')
  block(x+13,y+4,2,4,'#b7521d');block(x+2,y+5,6,1,'#9e3418');block(x+2,y+7,4,1,'#9e3418')
  cross(x+20,y-2+sin(clock*7)*2,round(2+cos(clock*6)),IVORY)
 }
 function runner(g,catX){
  const won=g.state==='won',bumped=g.state==='failed',air=g.y>1,run=g.state==='running'&&!air
  const phase=floor(g.clock*14)%6,step=run?feet[phase]:[0,0,0,0]
  const base=round(113-g.y-(run&&phase%3===0?1:0)-(won?11:0))
  const x=catX-3
  const height=air?(g.vy>0?2:-1):0
  const squash=g.land>.045||bumped?2:0
  const y=base-11+squash-height
  block(x+1,112,18,2,'#10183598')
  if(run&&g.clock>.1){
    for(let f=0;f<4;f++){
     const t=(g.clock*3.6+f*.25)%1
     block(x-11*t-1,111-5*t+(f%2)*2,1+round(t*2),1+round(2*t),t<.6?'#fff4cebe':'#ffe8c780')
    }
  }
  // A curved tail, two legs in back and two on the near side.
  for(let j=0;j<11;j++){
   const h=round((run||air?3+(air?g.vy/130:0):8)*(j/10)**2 + 1.5*sin(g.clock*11+j*.42))
   block(x-j,y+2-h,3,5,INK);block(x-j,y+3-h,3,3,j>7?IVORY:j===5?'#ae4d27':MAC)
  }
  for(const xx of [x+4-step[1],x+12-step[0]]){block(xx,base-6,4,6,INK);block(xx+1,base-5,2,4,'#be5d30')}
  block(x,y-1,14,10,INK);block(x-2,y+2,19,5,INK);block(x+1,y-2,11,3,INK)
  block(x,y+1,15,6,MAC);block(x+1,y,13,3,MAC);block(x+2,y-1,10,2,MAC)
  for(const j of [2,6])block(x+j,y,2,3,'#bc5129')
  block(x+3,y+5,11,3,IVORY)
  const feetpos=[[x+1-step[0]-(air?2:0),base-5-step[2]-(air?1:0)],[x+10+step[1]+(air?4:0),base-5-step[3]-(air?2:0)]]
  for(const [j,[a,b]] of feetpos.entries()){
   block(a,b,5,5,INK);block(a+1,b,3,4,MAC);block(a+1,b+2,3,2,IVORY)
  }
  const hy=y-6+(bumped?2:0)
  block(x+7,hy-3,4,6,INK);block(x+8,hy-2,4,5,INK);block(x+8,hy-1,2,3,'#f29a69')
  block(x+17,hy-3,4,6,INK);block(x+16,hy-2,4,5,INK);block(x+18,hy-1,2,3,'#f29a69')
  block(x+7,hy+1,15,9,INK);block(x+8,hy,13,11,INK);block(x+8,hy+2,13,7,MAC);block(x+9,hy+1,11,8,MAC)
  block(x+12,hy+1,2,3,'#c85229');block(x+16,hy+1,1,2,'#c85229')
  block(x+10,hy+7,10,3,IVORY);block(x+14,hy+6,4,4,IVORY)
  for(const j of [12,19]){
   block(x+j,hy+4+(bumped?1:0),bumped?2:1,bumped?1:3,INK)
  }
  block(x+15,hy+7,2,1,INK);mark(x+10,hy+6,'#db5551')
  block(x+7,hy+11,12,3,INK);block(x+8,hy+11,10,2,scarf);mark(x+18,hy+12,IVORY)
  for(let i=0;i<8;i++)block(x+6-i,hy+11+round(sin(g.clock*11+i*.5)*1.1),2,2,scarf)
  if(bumped){cross(x+5,hy-8,2,IVORY);cross(x+16,hy-10,3,GOLD)}
  if(won){
   block(x+10,hy-11,7,3,INK);block(x+11,hy-12,2,2,INK);block(x+15,hy-12,2,2,INK)
   block(x+11,hy-11,5,2,'#f3374c');block(x+12,hy-9,3,2,'#f3374c');mark(x+13,hy-7,'#ec3548')
   for(const j of [1,2,3,4,5,6])cross(x+10+sin(j)*22,hy-3+cos(j)*16,j%3?1:2,j%2?IVORY:GOLD)
  }
 }
 return function render(g,spans,catX,live){
  railScene(g)
  locomotive(spans[1]+79-g.x,g)
  if(g.bag<2){
   block(catX+late,113,early-late+1,6,INK)
   block(catX+late,114,early-late+1,4,live?'#5fffb1':GOLD)
   for(let j=0;j<5;j++)block(catX+late+1+j*7,114,2,4,IVORY)
   if(live){
    block(catX+29,78,7,4,INK);block(catX+30,75,5,5,INK);block(catX+31,73,3,4,INK)
    block(catX+32,75,1,6,IVORY);block(catX+31,77,3,1,IVORY)
   }
  }
  for(let i=0;i<2;i++){
   const x=spans[i]-g.x
   if(x<-33||x>308)continue
   suitcase(i,x)
   if(g.hit!==i&&i>=g.bag)token(x,g.clock)
  }
  runner(g,catX)
  if(g.flash>.01){
   for(let i=0;i<10;i++){
    const a=i*PI/5,r=4+(1-g.flash)*21
    cross(catX+6+sin(a)*r,70+cos(a)*r,i%2?1:2,i%2?GOLD:IVORY)
   }
  }
 }
}
