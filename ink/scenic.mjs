
// City illustrations are still prints. The railway, weather and visitors are
// painted on a separate, coarser pixel layer for a clean silhouette in motion.
const sets=['uk','cn'].map(name=>{
 const image=new Image()
 image.decoding='async'
 image.src=new URL('./art/'+name+'.webp',import.meta.url)
 return image
})
export const atlasesReady=sets.map(img=>img.decode().catch(()=>{}))
export function ready(i){
 const img=sets[i>>1]
 return img.complete&&img.naturalWidth>0
}
export function vista(ctx,index,W,H,top=0,bottom=H,extraSky=false){
 if(!ready(index))return false
 const img=sets[index>>1],sw=img.naturalWidth,sh=img.naturalHeight/2
 const h=bottom-top
 const [sky,edge]=[['#225fbf','#4389ec'],['#326dd2','#548ef0'],['#803b77','#ce7a8f'],['#0d1540','#192f77']][index]
 const hFrame=Math.round(Math.min(h, W*(extraSky?.684:.93)))
 const wFrame=Math.max(W,Math.round(hFrame*1.99))
 const offset=Math.floor((W-wFrame)*[.71,.735,.727,.765][index])
 const y=bottom-hFrame
 ctx.save()
 ctx.imageSmoothingEnabled=false
 const grad=ctx.createLinearGradient(0,0,0,Math.max(1,y+1))
 grad.addColorStop(0,sky);grad.addColorStop(1,edge)
 ctx.fillStyle=grad;ctx.fillRect(0,0,W,H)
 // Take the two frames from a square atlas, keeping skyline aspect ratios intact.
 const cut=Math.max(0,(sh-sw*hFrame/wFrame)*.08)
 ctx.drawImage(img,0,(index%2)*sh+2+cut,sw,Math.min(sh-4-cut,sw*hFrame/wFrame),offset,y,wFrame,hFrame)
 if(y>top+2){
  const grain=ctx.createLinearGradient(0,y-1,0,y+Math.round(hFrame*.1))
  grain.addColorStop(0,edge);grain.addColorStop(1,edge+'00')
  ctx.fillStyle=grain;ctx.fillRect(0,y-1,W,Math.ceil(hFrame*.11))
 }
 ctx.restore();return true
}

