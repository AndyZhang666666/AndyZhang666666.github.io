// Deterministic station games. Pixel distances and the stall's fictional
// willingness-to-pay examples never feed the portfolio's real calculators.
export const clip=(x,a,b)=>Math.max(a,Math.min(b,x))
export const mailRoutes=[
 {x:299,y:100,wind:13,aim:31},
 {x:288,y:84,wind:-17,aim:38},
 {x:305,y:121,wind:-9,aim:43},
 {x:274,y:90,wind:18,aim:42}
]
export function flight(index,angle){
 const {x,y,wind}=mailRoutes[index],vx=142,gravity=106
 const duration=2*(x-39)/(vx+Math.sqrt(vx*vx+2*wind*(x-39)))
 const rise=vx*Math.tan(Math.PI*angle/180)
 const point=t=>({x:39+vx*t+wind*t*t/2,y:134-rise*t+gravity*t*t/2})
 const perfect=(134-y)/duration+gravity*duration/2
 const ts=duration*.62,stamp={x:point(ts).x,y:134-perfect*ts+gravity*ts*ts/2-4}
 const offset=point(duration).y-y
 const bonus=Math.abs(point(ts).y-stamp.y)<=8
 const stars=Math.abs(offset)<=16 ? 1+Number(bonus)+Number(Math.abs(offset)<=4):0
 return {point,stamp,offset,stars,bonus,duration,ts,angle}
}

// Each port is a bit (north, east, south, west). A train may enter a
// tile only through a connected port. Only its actual route collects proof.
export const switches=[
 {proof:2,rail:[0,6,10,12,0, 10,9,0,3,10, 0,3,10,9,0],scramble:{6:3,8:1}},
 {proof:13,rail:[6,10,12,0,0, 9,0,5,6,10, 0,0,3,9,0],scramble:{0:3,2:2,7:1,13:3}},
 {proof:12,rail:[6,12,0,6,12, 9,5,0,5,3, 0,3,10,9,0],scramble:{1:3,5:3,6:1,8:1,9:2,11:2,13:3}}
]
export function rotate(m,n=1){
 for(let j=0;j<n;j++) m=(m*2&15)|(m>>3)
 return m
}
export function startRails(i){
 const {rail,scramble}=switches[i]
 return rail.map((m,k)=>rotate(m,scramble[k]||0))
}
export function par(i){
 const tiles=startRails(i)
 return tiles.reduce((sum,v,k)=>sum+[0,1,2,3].find(n=>rotate(v,n)===switches[i].rail[k]),0)
}
export function trace(i,tiles){
 let pos=5,entry=8,proof=false
 const way=[]
 const end=(reason,at)=>({way,reason,at,proof,ok:reason==='ok'})
 while(way.length<16){
  const mask=tiles[pos]
  if(!(mask&entry))return end('break',pos)
  if(way.some(s=>s.pos===pos))return end('loop',pos)
  if(pos===switches[i].proof)proof=true
  const out=mask^entry
  way.push({pos,entry,out,proof})
  if(pos===9&&out===2)return end(proof?'ok':'skip',-1)
  if((pos%5===0&&out===8)||(pos%5===4&&out===2))return end('break',pos)
  const next=pos+({1:-5,2:1,4:5,8:-1})[out]
  if(!tiles[next])return end('break',pos)
  pos=next;entry=rotate(out,2)
 }
 return end('loop',pos)
}

// The fixed-focus viewfinder exposes the exact frame that gets printed.
// One pass is long enough to look up from the shutter. The next has no gap.
export const cameraFocus=120
export const cameraAngles=[98,127,161]
export function imageScore(idx,x){
 const distance=x-cameraFocus
 const stars=Math.abs(distance)<=6?3:Math.abs(distance)<=15?2:Math.abs(distance)<=26?1:0
 return {distance,stars,ms:Math.round(distance*1000/cameraAngles[idx])}
}
export const costs=[8,12,16]
export const markets=[
 [[8,8,8,12,12,16],[8,12,12,12],[12,16]],
 [[8,8,8,8,12],[8,12,12],[12,16,16,16]],
 [[12,12,12,12,16],[8,12,16],[8,8,8,12]]
]
export const boxes=6,prepCost=30
export function till(scenario,prices){
 let left=boxes, revenue=0
 const turns=prices.map((price,index)=>{
  const guests=markets[scenario][index]
  const seats=[]
  guests.forEach((limit,j)=>{
   if(limit>=price&&left>0){left--;revenue+=price;seats.push(j)}
  })
  return {price,guests,seats,left,revenue}
 })
 return {turns,left,revenue,net:revenue-prepCost,done:prices.length===3||left===0}
}
export function marketGoal(scenario,prefix=[]){
 let best=-Infinity,plan=[]
 for(const p of costs)for(const q of costs)for(const r of costs){
  const order=[p,q,r]
  if(prefix.some((v,i)=>order[i]!==v))continue
  const v=till(scenario,order)
  if(v.net>best){best=v.net;plan=order.slice(0,v.turns.findIndex(t=>!t.left)+1||3)}
 }
 return {best,plan,goal:best-8}
}
export function profitStars(scenario,net){
 const {best,goal}=marketGoal(scenario)
 return net===best?3:net>=best-4?2:net>=goal?1:0
}

