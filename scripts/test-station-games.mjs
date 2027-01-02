import assert from 'node:assert/strict'
import {flight,mailRoutes,marketGoal,markets,boxes,prepCost,till,costs,profitStars,switches,rotate,par,startRails,trace,cameraAngles,cameraFocus,imageScore} from '../ink/platform/rules.mjs'

for(const [i,target] of mailRoutes.entries()){
 const hits=[0,0,0,0]
 for(let a=26;a<=49;a+=.5){
  const f=flight(i,a),end=f.point(f.duration)
  assert(Math.abs(end.x-target.x)<1e-6)
  assert(Math.abs(end.y-target.y-f.offset)<1e-6)
  assert.equal(!!f.stars,Math.abs(f.offset)<=16)
  assert.equal(f.bonus,Math.abs(f.point(f.ts).y-f.stamp.y)<=8)
  hits[f.stars]++
 }
 assert(hits[3]>0&&hits[0]>0)
 console.log('flight',i+1,'stars',hits)
}
for(const [i,r] of switches.entries()){
 const movable=Object.keys(r.scramble),count=4**movable.length
 let optimum=Infinity
 for(let j=0;j<count;j++){
  const tiles=startRails(i)
  let v=j,distance=0
  for(const id of movable){
   const turn=v%4;tiles[id]=rotate(tiles[id],turn)
   distance+=turn;v=Math.floor(v/4)
  }
  const result=trace(i,tiles)
  const path=result.way.map(k=>k.pos)
  assert.equal(new Set(path).size,path.length)
  assert.equal(result.proof,path.includes(r.proof))
  if(result.ok){
   assert.equal(path[0],5);assert.equal(path.at(-1),9);assert(result.proof)
   optimum=Math.min(optimum,distance)
  }
 }
 assert.equal(optimum,par(i))
 console.log('signal',i+1,count,'configurations · minimum turns',optimum)
}
const legal=trace(0,switches[0].rail),shortcut=trace(0,startRails(0))
assert.equal(shortcut.reason,'skip')
assert.equal(shortcut.way.length,legal.way.length)
assert(legal.ok&&!shortcut.ok)
for(const [i,speed] of cameraAngles.entries()){
 for(let d=0;d<=110;d++)for(const k of [-1,1]){
  const snap=imageScore(i,cameraFocus+d*k)
  assert.equal(snap.stars,d<=6?3:d<=15?2:d<=26?1:0)
  assert(Math.abs(snap.ms-1000*k*d/speed)<=.501)
 }
}
for(const [i,waves] of markets.entries()){
 const samples=[]
 for(const p of costs)for(const q of costs)for(const r of costs){
  const ask=[p,q,r],a=till(i,ask)
  // Price of each ticket sold, in boarding order. Spare tickets expire unsold.
  const paid=waves.flatMap((crowd,j)=>crowd.filter(cap=>cap>=ask[j]).map(()=>ask[j])).slice(0,boxes)
  assert.equal(a.left,boxes-paid.length)
  assert.equal(a.net,paid.reduce((sum,v)=>sum+v,-prepCost))
  assert.equal(a.done,true)
  samples.push({ask,net:a.net})
 }
 const {plan,best}=marketGoal(i)
 assert.equal(best,Math.max(...samples.map(e=>e.net)))
 assert.equal(till(i,plan).net,best);assert.equal(profitStars(i,best),3)
 assert.equal(till(i,[8,8,8]).net,18)
 for(const {ask} of samples)for(let k=1;k<=2;k++){
  const prefix=ask.slice(0,k)
  if(till(i,prefix).done)continue
  const rest=samples.filter(e=>prefix.every((x,j)=>e.ask[j]===x))
  const optimal=marketGoal(i,prefix)
  assert.equal(optimal.best,Math.max(...rest.map(e=>e.net)))
  assert.deepEqual(optimal.plan.slice(0,k),prefix)
 }
 console.log('market',i+1,samples.length,'policies · best',best,plan)
}
console.log('PASS all 13 variations')
