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
// Each explanation follows the actual ordering in the mood library.
export function moodGuide(index){
 const choices=[
  ['让空白带路、沿竖排慢读，或像翻杂志一样停在一个字上。','Start with space, a vertical column, or a single editorial initial.'],
  ['从左到右，试试整齐的网格、清楚的章节和醒目的几何标记。','Compare a precise grid, an editorial hierarchy and a geometric landmark.'],
  ['让字重复、让标题倾斜，或用一组曲线把视线拉进来。','Repeat the headline, tilt the type or lead the eye with curves.'],
  ['先看画面、先看光的轮廓，还是先读一列题字？','Lead with a scene, a sunburst or a book title.'],
  ['套印像旧唱片，剪纸像手作贺卡，金色拱门像剧院票根。','Try the mood of a record sleeve, handmade card or theatre ticket.'],
  ['同一行字，可以让波纹、字形节奏或错位来打破秩序。','Disrupt the grid with waves, repeated type or an offset title.']
 ];
 return t(...choices[index]);
}

function readings(room,copy){
 const l=artworkLayout(room,copy);
 const [p,i]=posterPalette(DIRECTIONS[l.id],room.canvas,room.posterSettings).map(luminance);
 const contrast=(Math.max(p,i)+.05)/(Math.min(p,i)+.05);
 const ratio=l.size/l.subtitleSize;
 const rows=[
  [t('标题 / 说明字号','Title / caption'),ratio.toFixed(1)+'×'],
  [t('文字 / 纸色对比','Ink contrast'),contrast.toFixed(1)+' : 1'],
  [t('页边 / 画幅宽度','Side margin'),(100*l.pad/l.w).toFixed(1)+'%']
 ];
 return {l,ratio,contrast,rows};
}
export function diagnose(room,copy){
 const {l,ratio,contrast,rows}=readings(room,copy),settings=room.posterSettings||{};
 const trial=patch=>({...room,posterSettings:{...settings,...patch}});
 const fit=()=>[1,.9,.8,.7,.65].map(titleScale=>trial({lineBreaks:'auto',titleScale})).find(r=>artworkLayout(r,copy).ok);
 const suggestions=[];
 function offer(label,why,next,index){
  if(!next)return;
  const measure=readings(next,copy);
  if(!measure.l.ok||index!=null&&measure.rows[index][1]===rows[index][1])return;
  suggestions.push({label,why,next,after:measure.rows});
 }
 if(!l.ok){
  offer(t('重排','Reflow'),t('当前内容放不下。试试重新断行和调整标题，所有原文都保留。','Refit the title and lines without removing words.'),fit());
 }else{
  if(l.art.image&&l.art.imageFit==='fill'&&Math.abs(Math.log((l.art.image.width/l.art.image.height)/(l.media.width/l.media.height)))>.25){
   offer(t('保留全图','Full image'),t('图片和画框比例不同。试试保留完整画面，比较边缘的细节。','Compare the full image with the cropped edges.'),{...room,artwork:{...room.artwork,imageFit:'fit'}});
  }
  const strong=contrast<4.5;
  function ink(){
   const more=strong||(settings.contrastDelta||0)<10;
   const alt=trial({contrastDelta:more?28:0});
   if(!strong&&readings(alt,copy).contrast<4.5)return;
   offer(t('明暗','Contrast'),strong?t('小字和纸色接近。拉开明暗后，再看日期与落款。','Small type is faint. Compare the date in stronger contrast.'):
    t('看看日期和落款。文字与纸色相差越大，小字通常越醒目。','Check the small print as the ink moves closer to or further from the paper tone.'),alt,1);
  }
  if(strong)ink();
  const larger=ratio<3.4;
  for(const titleScale of (larger?[1.3,1.14,.78]:[.81,.68,1.25])){
   const next=trial({titleScale}),size=artworkLayout(next,copy).size;
   if(Math.abs(size-l.size)<3)continue;
   const count=suggestions.length;
   offer(t('主次','Type size'),size>l.size?t('放大标题。把画面拿远一点，看第一眼能否读到主题。','Enlarge the headline and check what you read from a distance.'):t('缩小标题，给画面更多空间。看看视线会不会先落在图上。','Reduce the title to give the image more room. Which do you see first?'),next,0);
   if(count!==suggestions.length)break;
  }
  const wider=(settings.marginDelta||0)<1;
  offer(t('留白','Margins'),wider?t('两侧多留一点空白，让文字往中间收。注意标题有没有换行。','Widen the margins and watch how the headline wraps.'):t('收窄两侧留白，看看长标题能不能读得更连贯。','Narrow the margins and see how long lines read.'),trial({marginDelta:wider?3:-2}),2);
  if(!strong)ink();
 }
 return {rows,suggestions,next:suggestions[0]?.next,why:suggestions[0]?.why||t(l.issues.join('。')||'当前排版已适合这份内容。',l.ok?'This copy fits the layout.':'Try shorter text or another layout.')};
}

export function checkLayout(room,copy,apply,dirty=false){
 const {rows,suggestions,why}=diagnose(room,copy);
 const $=sheet('diagnosis',t('设计诊断','Layout check'),
  '<div class="edition-pad">'+(dirty?'<p>'+t('当前检查的是已应用的画布。未更新的编辑仍保留。','Checking the applied canvas. Your draft is safe.')+'</p>':'')+
  '<div id="checkOptions">'+(suggestions.length>1?suggestions.map(({label},i)=>'<button data-trial="'+i+'">'+label+'</button>').join(''):'')+'</div>'+
  '<div aria-live="polite"><p id="whyTrial"></p><div class="readings"></div></div>'+
  '<div class="sideprints"><figure>'+posterSvg(room,copy)+'<figcaption>'+t('当前画布','Current')+'</figcaption></figure>'+
  (suggestions.length?'<figure><div id="trialPrint"></div><figcaption>'+t('试排','Trial')+'</figcaption></figure>':'')+'</div></div>'+
  '<div class="proof-actions"><button id="keepLayout">'+t('保留当前','Keep current')+'</button>'+
  (suggestions.length?'<button class="ink-button" id="useLayout">'+t('仅此张采用','Apply to this print')+'</button>':'')+'</div>');
 const close=()=>$('#keepLayout').closest('dialog').close();
 $('#keepLayout').onclick=close;
 function draw(index){
  const option=suggestions[index];
  for(const button of $('#checkOptions').children)button.setAttribute('aria-pressed',String(+button.dataset.trial===index));
  $('#whyTrial').textContent=option?.why||why;
  $('.readings').innerHTML=rows.map(([label,old],i)=>{
   const after=option?.after[i][1];
   return '<span><b>'+label+'</b>'+old+(after&&after!==old?'<strong> → '+after+'</strong>':'')+'</span>';
  }).join('');
  if(!option)return;
  $('#trialPrint').innerHTML=posterSvg(option.next,copy);
  $('#useLayout').onclick=()=>{apply(option.next);close();};
 }
 $('#checkOptions').onclick=e=>{if(e.target.dataset.trial!==undefined)draw(+e.target.dataset.trial);};
 draw(0);
}
