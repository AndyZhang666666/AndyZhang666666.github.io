import {sheet} from './proof.js?v=4';
import {themes} from './themes.js?v=4';
import {t} from './studies.js?v=4';
import {posterSvg} from './experiments.js?v=4';
import {DIRECTIONS} from './studio-directions.js?v=4';
import {artworkLayout,posterPalette} from './artwork.js?v=4';
import {escapeXml} from './editions.js?v=4';

export function pickTheme(room,apply){
 const items=themes(),groups=[...new Set(items.map(row=>row.group))];
 const $=sheet('themes',t('换一份内容','Try another brief'),
  '<div class="edition-pad"><div class="chooser"><select id="subjects" aria-label="'+t('主题分类','Subject')+'">'+groups.map(g=>'<option>'+g+'</option>').join('')+'</select>'+
  '<span>'+t('保留当前构图和主图，只替换文字。','Keep your layout and image. Replace text only.')+'</span></div><div id="themeProofs"></div></div>');
 function draw(){
  const gallery=$('#themeProofs');
  gallery.innerHTML=items.map(({group,copy,details},i)=>{
   if(group!==$('#subjects').value)return '';
   const variant={...room,draftContent:copy,artwork:{...room.artwork,details}};
   const ok=artworkLayout(variant,copy).ok;
   return '<button data-brief="'+i+'">'+posterSvg(variant,copy)+'<span>'+copy[0]+'</span><b>'+copy[1]+'</b>'+(!ok?'<small>'+t('需调整排版','Needs fitting')+'</small>':'')+'</button>';
  }).join('');
 }
 $('#subjects').onchange=draw;
 $('#themeProofs').onclick=e=>{
  const el=e.target.closest('[data-brief]');
  if(el&&apply(items[Number(el.dataset.brief)]))el.closest('dialog').close();
 };
 draw();
}

function luminance(colour){
 const rgb=colour.slice(1).match(/../g).map(s=>parseInt(s,16)/255)
  .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
 return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
}
export function diagnose(room,copy){
 const l=artworkLayout(room,copy),settings=room.posterSettings||{};
 const [p,i]=posterPalette(DIRECTIONS[l.id],room.canvas,settings).map(luminance);
 const contrast=(Math.max(p,i)+.05)/(Math.min(p,i)+.05);
 const ratio=l.size/l.subtitleSize;
 const rows=[
  [t('层级','Hierarchy'),t('标题是说明字号的 ','Headline / subtitle ')+ratio.toFixed(1)+'×'],
  [t('明暗','Contrast'),t('主墨色与纸色 ','Ink to paper ')+contrast.toFixed(1)+' : 1'],
  [t('边距','Margin'),(100*l.pad/l.w).toFixed(1)+t('% 的画面宽度','% of width')]
 ];
 const trial=patch=>({...room,posterSettings:{...settings,...patch}});
 const fit=()=>[1,.9,.8,.7,.65].map(titleScale=>trial({lineBreaks:'auto',titleScale})).find(r=>artworkLayout(r,copy).ok);
 let next,why;
 if(!l.ok){
  next=fit();
  why=next?t('当前内容放不下。试试重新断行和调整标题，所有原文都保留。','Reflow the title and lines without removing words.'):t(l.issues.join('。'),'This layout needs a shorter brief or a different format.');
 }else if(contrast<4.5){
  next=trial({contrastDelta:10});
  why=t('小字和纸色接近。加深墨色对比，再看日期和落款。','Small type is faint. Check the date in stronger contrast.');
 }else if(l.art.image&&l.art.imageFit==='fill'&&Math.abs(Math.log((l.art.image.width/l.art.image.height)/(l.media.width/l.media.height)))>.25){
  next={...room,artwork:{...room.artwork,imageFit:'fit'}};
  why=t('图片和画框比例不同。试试保留完整画面，比较边缘的细节。','The frame crops your picture. Compare the complete image.');
 }else{
  const larger=ratio<3.4;
  next=trial({titleScale:larger?1.26:.81});
  if(!artworkLayout(next,copy).ok||Math.abs(artworkLayout(next,copy).size-l.size)<3){
   next=trial({marginDelta:settings.marginDelta>=2?-1:2});
   why=t('把两侧边距换一档。看看第一眼先读到文字，还是先看到图形。','Compare the margins. Do you notice the type or the image first?');
  }else why=larger?t('标题和说明大小较接近。放大标题，试试远看时能否先读到它。','Try a stronger headline for reading at a distance.'):t('标题层级已经很清楚。试着让标题退一点，给画面更多空间。','Your title stands out. Try a smaller headline to let the image lead.');
 }
 if(next&&!artworkLayout(next,copy).ok)next=null;
 return {rows,why,next};
}
export function checkLayout(room,copy,apply){
 const {rows,why,next}=diagnose(room,copy);
 const show=(r,label)=>'<figure>'+posterSvg(r,copy)+'<figcaption>'+label+'</figcaption></figure>';
 const $=sheet('diagnosis',t('设计诊断','Layout check'),
  '<div class="edition-pad"><div class="readings">'+rows.map(([k,v])=>'<span><b>'+k+'</b>'+v+'</span>').join('')+
  '</div><p>'+escapeXml(why)+'</p><div class="sideprints">'+show(room,t('当前画布','Current'))+(next?show(next,t('试排','Trial')):'')+'</div></div>'+
  '<div class="proof-actions"><button id="keepLayout">'+t('保留当前','Keep current')+'</button>'+
  (next?'<button class="ink-button" id="useLayout">'+t('仅此张采用','Use on this print')+'</button>':'')+'</div>');
 const close=()=>$('#keepLayout').closest('dialog').close();
 $('#keepLayout').onclick=close;
 if(next)$('#useLayout').onclick=()=>{apply(next);close();};
}
