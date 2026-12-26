import {t} from './studies.js?v=6.1';
import {posterSvg} from './experiments.js?v=6.1';
import {artworkLayout,posterPalette} from './artwork.js?v=6.1';
import {DIRECTIONS} from './studio-directions.js?v=6.1';
import {sheet} from './proof.js?v=6.1';

const layers={
  margin:['留白','Space','把两边空出来','Leave room at the edges','往右拖，两侧的空白变宽。看看文字和图形的边缘，哪一处跟着动了？','Drag right to widen the margins. Which edges of the type and artwork move together?'],
  grid:['网格','Grid','文字沿哪条线站齐？','Find the common edge','竖线标出页边和标题的起点，横线穿过文字基线。看看哪些元素故意错开了。','Vertical guides trace margins and the title axis. Horizontal lines mark baselines. Notice what breaks alignment.'],
  font:['字体','Type','看字的笔画和收尾','Look at the strokes','放大标题，看看笔画的末端。回到画布可以单独比较两种字体。','Zoom in on the terminals. Back on the canvas you can compare typefaces in isolation.'],
  colour:['色彩','Ink','让墨色深一点','How dark is the ink?','往左减淡，往右加深。缩小看，检查小字还能不能读清。','Lighten or deepen the ink. Check the smaller text at a distance.'],
  scale:['层级','Scale','你先读到哪一句？','What do you read first?','只改标题大小，看看它和说明的关系。数字标出设计层级示意。','Resize the title. The numbers suggest a hierarchy, not measured eye movements.'],
  shape:['构图','Form','看文字和图形怎么分位置','Find the balance','色块标出标题、说明和主视觉预留区。试着想象去掉其中一块，画面会往哪边偏？','The blocks map the headline, caption and visual area. How would the balance shift if you removed one?']
};
const sliders={
  margin:['marginDelta',-2,3,.1,'页边增减','Margin offset'],
  colour:['contrastDelta',-24,40,1,'墨色深浅','Ink depth'],
  scale:['titleScale',65,130,1,'标题字号','Title scale']
};

function overlay(svg,l,layer,canvas){
  const {pad:p,w,h,titleX,usable,media,titleY,subY,footerY,asym}=l;
  const axis=titleX+((l.center??(canvas.alignment==='centered'))?usable/2:asym);
  const line=(x,y,X,Y)=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="#107f80" stroke-width="2" stroke-dasharray="9 6"/>';
  const block=(x,y,width,height,c='#177870')=>'<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+Math.max(0,height)+'" fill="'+c+'" stroke="'+c+'" stroke-width="2" fill-opacity=".14"/>';
  // Actual text bounds including the rotated and overprinted headings.
  function bounds(y,lines,spacing) {
    const points=[];
    const group=svg.querySelector(y===titleY?'[data-print=headline]':'[data-print=caption]');
    if(group){const b=group.getBBox();return [b.x,b.y,b.width,b.height];}
    for(const node of svg.querySelectorAll('text[text-anchor]')){
      const base=+node.getAttribute('y');
      if(!lines.some((_,i)=>Math.abs(base-y-i*spacing)<.01))continue;
      const b=node.getBBox(),matrix=svg.getScreenCTM().inverse().multiply(node.getScreenCTM());
      for(const x of [b.x,b.x+b.width])for(const yy of [b.y,b.y+b.height])points.push(new DOMPoint(x,yy).matrixTransform(matrix));
    }
    if(!points.length)return [axis,y-l.size,usable,l.size];
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    return [Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)];
  }
  const title=bounds(titleY,l.title,l.size*1.12),sub=bounds(subY,l.subtitle,l.subtitleSize*1.48);
  let marks='';
  if(layer==='grid'){
    for(const x of new Set([p,axis,w-p]))marks+=line(x,0,x,h);
    if(l.vertical)for(let i=0;i<l.title.length;i++){const a=title[0]+l.size*.5+i*l.size*1.2;marks+=line(a,0,a,h);}
    for(const y of [h*.077,...(l.vertical?[titleY]:l.title.map((_,i)=>titleY+i*l.size*1.12)),subY,footerY])marks+=line(0,y,w,y);
  }
  if(layer==='margin')marks=block(0,0,p,h)+block(w-p,0,p,h);
  if(layer==='shape')marks=block(...title)+block(...sub,'#b85c30')+block(media.x,media.y,media.width,media.height,'#385393');
  if(layer==='font')marks=line(0,titleY,w,titleY)+line(0,title[1],w,title[1]);
  if(layer==='scale')marks=[title,sub].map(([x,y,b,height],i)=>{
    const cx=Math.max(24,x-32),cy=y+height/2;
    return '<circle cx="'+cx+'" cy="'+cy+'" r="22" fill="#16605a"/><text x="'+cx+'" y="'+(cy+9)+'" text-anchor="middle" font-size="26" fill="white">'+(i+1)+'</text>';
  }).join('');
  svg.insertAdjacentHTML('beforeend','<g data-overlay="" aria-hidden="true">'+marks+'</g>');
  return title;
}
export function openLens(room,copy,apply){
  const original={...room.posterSettings},draft={...original};
  let layer='margin',before=false,zoom=false;
  const $=sheet('lens',t('设计透视镜','Design lens'),`
  <div class="lens-body">
   <div class="lens-stage">
    <div id="plate"></div>
    <div class="lens-view"><button id="originalView">${t('看原稿','Original')}</button><button id="zoomTitle">${t('放大标题','Zoom title')}</button></div>
   </div>
   <div class="lens-tools">
    <div class="layer-tabs">${Object.entries(layers).map(([key,v])=>'<button data-layer="'+key+'">'+t(v[0],v[1])+'</button>').join('')}</div>
    <div class="lens-note"><h2></h2><p></p></div>
    <div id="lensControl"></div><output id="lensMetric"></output>
    <div class="proof-actions"><button id="cancelLens">${t('取消','Cancel')}</button><button class="ink-button" id="commitLens"></button></div>
   </div>
  </div>`);
  const dialog=$('.lens-body').closest('dialog');
  function draw(){
    const shown={...room,posterSettings:before?original:draft};
    const l=artworkLayout(shown,copy);
    const colours=posterPalette(DIRECTIONS[l.id],room.canvas,shown.posterSettings);
    $('#plate').innerHTML=posterSvg(shown,copy);
    const svg=$('#plate > svg');
    const [x,y,width,height]=overlay(svg,l,layer,room.canvas);
    if(before)svg.querySelector('[data-overlay]').remove();
    if(zoom){
      const boxW=Math.min(l.w,Math.max(l.w*.43,l.size*3.2)),boxH=boxW*l.h/l.w;
      const left=Math.min(l.w-boxW,Math.max(0,x-24));
      svg.setAttribute('viewBox',[left,Math.max(0,Math.min(l.h-boxH,y+height/2-boxH/2)),boxW,boxH].join(' '));
    }
    $('#originalView').setAttribute('aria-pressed',before);
    $('#originalView').textContent=before?t('回到调整','Preview'):t('看原稿','Original');
    $('#zoomTitle').setAttribute('aria-pressed',zoom);
    $('#zoomTitle').textContent=zoom?t('看全图','Fit poster'):t('放大标题','Zoom title');
    const metric=$('#lensMetric');
    const base=artworkLayout({...room,posterSettings:original},copy);
    metric.textContent=({
      grid:t('标题轴线','Title axis')+'  '+Math.round(l.titleX+((l.center??(room.canvas.alignment==='centered'))?l.usable/2:l.asym))+' px',
      margin:t('左右页边各 ','Each margin ')+(before||base.pad===l.pad?'':base.pad+' → ')+l.pad+' px  /  '+(l.pad/l.w*100).toFixed(1)+'%',
      colour:t('纸 · 字 · 强调色','Paper · Type · Accent'),
      scale:t('标题 / 说明 ','Title / caption ')+Math.round(l.size)+' / '+l.subtitleSize+' px',
      font:t('标题占宽 ','Title width ')+Math.round(width/l.w*100)+'%',
      shape:t('主视觉预留 ','Visual area ')+Math.round(l.media.width)+' × '+Math.round(l.media.height)+' px'
    })[layer];
    if(layer==='colour')for(const color of colours){
      const dot=document.createElement('i');dot.style.backgroundColor=color;dot.title=color;metric.append(dot);
    }
    const changed=Object.keys(sliders).some(k=>{
      const key=sliders[k][0],fallback=k==='scale'?1:0;
      return (draft[key]??fallback)!==(original[key]??fallback);
    });
    if(layer==='colour')metric.prepend((Number(shown.posterSettings?.contrastDelta)||0)+'%  ');
    if(!l.ok){metric.textContent=t('内容过密，请缩小标题或减少页边。','Check text fit. Reduce size or spacing.');}
    $('#commitLens').hidden=before||(!l.ok&&changed);
    $('#commitLens').textContent=changed?t('应用到海报','Apply to poster'):t('完成','Done');
    $('#commitLens').onclick=()=>{if(!before&&(!changed||l.ok)){dialog.close();if(changed)apply(draft);}};
  }
  function choose(key){
    layer=key;before=false;
    for(const b of dialog.querySelectorAll('[data-layer]'))b.setAttribute('aria-pressed',b.dataset.layer===key);
    const v=layers[key];
    $('.lens-note h2').textContent=t(v[2],v[3]);
    $('.lens-note p').textContent=t(v[4],v[5]);
    const control=$('#lensControl');
    control.replaceChildren();
    if(sliders[key]){
      const [k,min,max,step,zh,en]=sliders[key],scale=key==='scale'?100:1;
      control.innerHTML='<label for="lensSlider">'+t(zh,en)+'</label><input type="range" id="lensSlider" min="'+min+'" max="'+max+'" step="'+step+'">';
      const slider=$('#lensSlider');
      slider.value=String((draft[k]??(scale===100?1:0))*scale);
      slider.oninput=()=>{before=false;draft[k]=Number(slider.value)/scale;draw();};
    }
    draw();
  }
  for(const b of dialog.querySelectorAll('[data-layer]'))b.onclick=()=>choose(b.dataset.layer);
  $('#originalView').onclick=()=>{before=!before;draw();};
  $('#zoomTitle').onclick=()=>{zoom=!zoom;draw();};
  $('#cancelLens').onclick=()=>dialog.close();
  choose(layer);
}
