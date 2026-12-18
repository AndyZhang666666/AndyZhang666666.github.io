// Use the same SVG as export. Downsampling suppresses differences too small to see.
async function pixels(svg) {
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=540;
    canvas.height=Math.round(540*image.naturalHeight/image.naturalWidth);
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return ctx.getImageData(0,0,canvas.width,canvas.height).data;
  } finally { URL.revokeObjectURL(url); }
}

export async function checkPaint([a,b]){
  if(a===b)return 'same';
  try{
    const [x,y]=await Promise.all([pixels(a),pixels(b)]);
    let changed=0;
    for(let i=0;i<x.length;i+=4){
      const delta=Math.max(Math.abs(x[i]-y[i]),Math.abs(x[i+1]-y[i+1]),Math.abs(x[i+2]-y[i+2]));
      if(delta>=8 && ++changed>=16)return 'different';
    }
    return 'same';
  }catch{return 'unknown';}
}
