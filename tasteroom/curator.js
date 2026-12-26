import {carryProof,describeProof,fields,axes,scopeName} from './carry.js?v=6.1';
import {withBrief} from './studio-state.js?v=5';
import {sheet} from './proof.js?v=6.1';
import {themes} from './themes.js?v=6.1';
import {t,valueName} from './studies.js?v=6.1';
import {OPTIONS} from './engine.js?v=6.1';
import {checkPaint} from './paint.js?v=4';
import {posterSvg,createComparison} from './experiments.js?v=6.1';
import {DIRECTIONS} from './studio-directions.js?v=6.1';
import {artworkLayout,posterPalette} from './artwork.js?v=6.1';
import {escapeXml} from './editions.js?v=6.1';

export function pickTheme(room,apply){
 const items=themes(),groups=[...new Set(items.map(row=>row.group))];
 const $=sheet('themes',t('换一份内容','Try another brief'),
  '<div class="edition-pad"><div class="chooser"><select id="subjects" aria-label="'+t('主题分类','Subject')+'">'+groups.map(g=>'<option>'+g+'</option>').join('')+'</select>'+
  '<span>'+t('保留当前构图和主图，只替换文字。','Keep your layout and image. Replace text only.')+'</span></div><div id="themeProofs"></div></div>');
 function draw(){
  const gallery=$('#themeProofs');
  gallery.innerHTML=items.map(({group,copy,details},i)=>{
   if(group!==$('#subjects').value)return '';
   const variant=withBrief(room,{copy,details});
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
  suggestions.push({label,why,next,axis:index,after:measure.rows});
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
  markChange($('.sideprints figure>svg'),room,copy,option.axis);
  markChange($('#trialPrint svg'),option.next,copy,option.axis);
  $('#useLayout').onclick=()=>{apply(option.next);close();};
 }
 $('#checkOptions').onclick=e=>{if(e.target.dataset.trial!==undefined)draw(+e.target.dataset.trial);};
 draw(0);
}

// Each sheet is local to the open dialog. The author can compare across briefs
// without granting a rule, changing the editor or touching the applied canvas.
export function secondBrief(room,copy,adopt,dirty=false){
 const $=sheet('briefCheck',t('换个用途，哪些偏爱值得留下？','Which choices travel to a new brief?'),
  `<div class="edition-pad">
    <div class="brief-filters">
      <div class="brief-choices" role="group" aria-label="${t('换一份文案','Choose a brief')}"></div>
      <label>${t('比较','Compare')}<select id="briefAxis">
        <option value="copy">${t('原稿与新稿','Original vs. new brief')}</option>
        <option value="typography">${t('只换字体','Typeface only')}</option>
        <option value="colorMood">${t('只换配色','Palette only')}</option>
        <option value="layoutDensity">${t('只换留白','Spacing only')}</option>
      </select></label>
    </div>
    <div id="carryControls">
      <div class="carry-mode" role="group" aria-label="${t('采用方式','Transfer mode')}">
       <button data-carry="all">${t('全部沿用','Keep all')}</button>
       <button data-carry="some">${t('部分沿用','Keep some')}</button>
       <button data-carry="fresh">${t('重新设计','Start over')}</button>
      </div>
      <div id="carryAxes" hidden><span>${t('保留','Keep')}</span>${axes.map(key=>'<button data-keep="'+key+'">'+t(...fields[key])+'</button>').join('')}</div>
    </div>
    <div class="sideprints"><figure><div id="firstPrint"></div><figcaption id="firstOutcome"></figcaption></figure>
      <figure><div id="briefPrint"></div><figcaption id="briefOutcome"></figcaption></figure></div>
    <div id="carryInfo"></div>
    <p id="briefPrompt" role="status"></p>
    <div class="brief-votes">
      <button data-again="yes">${t('这次也合适','Works again')}</button>
      <button data-again="no">${t('只适合原图','Only the first')}</button>
      <button data-favorite="0" hidden></button><button data-favorite="1" hidden></button>
    </div>
    <div id="briefDecision" role="status"></div>
    <div class="proof-actions"><button id="keepBrief">${t('保留原稿','Keep original')}</button>
      <button id="takeBrief" class="ink-button" hidden></button></div>
  </div>`);
 const collection=themes(),dialog=$('#keepBrief').closest('dialog');
 const samples=room.context==='work'?[0,17,8,4]:[17,0,8,4];
 const indices=samples.filter(i=>collection[i].copy[1]!==copy[1]).slice(0,3);
 if(!indices.includes(17))indices[2]=16;
 const scope=i=>[16,17].includes(i)?'work':'personal';
 let mode='all',proof=null;
 const kept=new Set(['typography','colorMood']);
 for(const m of room.effective())if(m.type==='explicit'&&m.preference===room.canvas[m.dimension])kept.add(m.dimension);
 const group=$('#carryControls');
 group.onclick=e=>{
   const {carry,keep}=e.target.dataset;
   if(carry)mode=carry;
   else if(keep){if(kept.has(keep))kept.delete(keep);else kept.add(keep);}
   else return;
   draw(chosen);
 };
 $('.brief-choices').innerHTML=indices.map(i=>`<button data-brief="${i}">${escapeXml(collection[i].copy[0])}</button>`).join('');
 const votes=new Map();
 const label=(axis,value)=>valueName(value,OPTIONS[axis][value]);
 let chosen=indices[0],epoch=0,choice=null;
 const stamp=(axis,index)=>axis+'/'+index;
 const prompt=msg=>$('#briefPrompt').textContent=(dirty?t('未应用的编辑仍在原处。','Your draft is safe. '):'')+msg;
 function recap(axis){
  const results=indices.filter(i=>votes.has(stamp(axis,i))).map(i=>[collection[i].copy[0],votes.get(stamp(axis,i))]);
  const reason=$('#briefDecision');
  if(!results.length){reason.textContent='';return;}
  const names=results.map(([kind,value])=>kind+' · '+label(axis,value)).join('　/　');
  const note=results.length<2?t('再换一份文案试试。','Now try another brief.'):
   new Set(results.map(([,v])=>v)).size>1?t('不同文案选得不同，建议分开用。','Different choices. Keep them separate.'):
   t('这几份文案的选择一致。','Same choice in these briefs.');
  reason.textContent=names+'　'+note+t('本轮试选不写入偏好。',' Nothing saved to preferences.');
 }
 function pick(button){
  const axis=$('#briefAxis').value;
  for(const b of $('.brief-votes').children)b.setAttribute('aria-pressed',String(b===button));
  const accept=$('#takeBrief');
  if(axis==='copy'){
   const ok=button.dataset.again==='yes';
   choice=ok?{starter:collection[chosen],proof}:null;
   const reason=ok?t('使用右稿后可随时换回。','You can return to the original.'):
    t('保留原稿，或只换一项看看差异。','Keep your original or compare one attribute.');
   $('#briefDecision').innerHTML=`<p>${reason} ${t('没有新增偏好。','No rule saved.')}</p><a href="/studio/script/">${t('换成剧本台词，作者怎样拒绝一次修改？','How can a writer reject an edit?')} ↗</a>`;
   accept.textContent=t('使用右稿','Use this version');
  }else{
   const value=button.dataset.favorite;
   votes.set(stamp(axis,chosen),value);
   choice={starter:collection[chosen],axis,value,proof};
   accept.textContent=t('将 '+button.dataset.side+' 稿放入画布','Use version '+button.dataset.side);
   recap(axis);
  }
  accept.hidden=!choice;
 }
 async function draw(i){
  chosen=i;
  const frame=++epoch,axis=$('#briefAxis').value;
  const starter=collection[i],compared=axis!=='copy';
  proof=carryProof(room,starter,scope(i),compared?'all':mode,kept);
  const view=proof.view;
  group.hidden=compared;
  for(const b of group.querySelectorAll('[data-carry]'))b.setAttribute('aria-pressed',b.dataset.carry===mode);
  $('#carryAxes').hidden=mode!=='some';
  for(const b of group.querySelectorAll('[data-keep]'))b.setAttribute('aria-pressed',kept.has(b.dataset.keep));
  const info=$('#carryInfo');
  info.replaceChildren();
  const items=compared?[t('在新用途里只改一项，不会自动记住。','One change only. Nothing is saved automatically.')]:describeProof(proof);
  for(const text of items){
    const row=document.createElement('span');
    row.textContent=text;
    info.append(row);
  }
  const sameCopy=mode!=='all';
  const pair=compared?createComparison(view,axis):null;
  const views=compared?pair.variants.map(canvas=>({...view,canvas})):[sameCopy?withBrief(room,starter):room,view];
  const copies=compared?[starter.copy,starter.copy]:[sameCopy?starter.copy:copy,starter.copy];
  const svgs=views.map((v,n)=>posterSvg(v,copies[n]));
  for(const b of $('.brief-choices').children)b.setAttribute('aria-pressed',String(Number(b.dataset.brief)===i));
  choice=null;
  $('#takeBrief').hidden=true;
  $('#briefDecision').replaceChildren();
  for(const b of $('.brief-votes').children){b.hidden=true;b.setAttribute('aria-pressed','false');}
  $('#firstPrint').innerHTML=svgs[0];
  $('#briefPrint').innerHTML=svgs[1];
  $('#firstOutcome').textContent=compared?'A　'+label(axis,views[0].canvas[axis]):sameCopy?t('新稿 · 全部沿用','New · All kept'):t('当前作品','Current');
  $('#briefOutcome').textContent=compared?'B　'+label(axis,views[1].canvas[axis]):scopeName(scope(i))+' · '+group.querySelector('[data-carry="'+mode+'"]').textContent;
  if(!views.every((v,n)=>artworkLayout(v,copies[n]).ok)){
   prompt(t('有一张文字放不下，请换份文案或调整排版。','Text overflows. Try another brief or adjust the layout.'));
   return;
  }
  if(!compared){
   const changed=axes.filter(k=>view.canvas[k]!==room.canvas[k]).map(k=>t(...fields[k]));
   const question=i===17?t('分享会在几点？扫一眼，时间好找吗？','Can you spot the start time?'):t('换了场合，第一眼能读到重点吗？','Can you spot the key detail?');
   const diff=changed.length?t('变化 · ','Changed · ')+changed.join(t('、',', ')):
    t('两稿的六项设置相同。','All six settings match.');
   prompt(mode==='all'?question:diff+t('　尺寸与主图不变。',' · Same size and photo.'));
   $('[data-again="yes"]').textContent=mode==='all'?t('这次也合适','Works again'):t('选右稿','Choose right');
   $('[data-again="no"]').textContent=mode==='all'?t('换种做法','Try another way'):t('回到全沿用','Keep all');
   for(const b of dialog.querySelectorAll('[data-again]'))b.hidden=false;
   return;
  }
  prompt(t('正在核对两张画面…','Checking both prints…'));
  const state=await checkPaint(svgs);
  if(frame!==epoch||!dialog.open)return;
  if(state!=='different'){
   prompt(t('无法看出明确差异，请换一项再试。','No clear difference. Try another attribute.'));
   return;
  }
  prompt(t('两张使用同一份新文案。A 沿用原稿设置，你更想留下哪张？','Same new copy. A keeps your original settings. Which works better?'));
  recap(axis);
  for(const [n,b] of dialog.querySelectorAll('[data-favorite]').entries()){
   const value=views[n].canvas[axis];
   b.dataset.favorite=value;
   b.dataset.side=n?'B':'A';
   b.textContent=t('选 ','Choose ')+b.dataset.side+' · '+label(axis,value);
   b.hidden=false;
   if(votes.get(stamp(axis,i))===value)pick(b);
  }
 }
 $('.brief-choices').onclick=e=>{if(e.target.dataset.brief)draw(Number(e.target.dataset.brief));};
 $('#briefAxis').onchange=()=>draw(chosen);
 $('.brief-votes').onclick=e=>{if(e.target.dataset.again==='no'){mode=mode==='all'?'some':'all';draw(chosen);return;}
   if(e.target.matches('button:not([hidden])'))pick(e.target);};
 $('#keepBrief').onclick=()=>dialog.close();
 $('#takeBrief').onclick=()=>{if(choice&&adopt(choice.starter,choice.axis,choice.value,choice.proof))dialog.close();};
 draw(chosen);
}

// Guides stay in the dialog DOM. The artwork renderer and exported bytes are untouched.
function markChange(svg,room,copy,axis){
 if(!svg)return;
 svg.querySelector('[data-check-guide]')?.remove();
 if(axis!==0&&axis!==2)return;
 const l=artworkLayout(room,copy),ns='http://www.w3.org/2000/svg';
 const g=document.createElementNS(ns,'g');
 g.setAttribute('aria-hidden','true');g.setAttribute('data-check-guide','');g.setAttribute('pointer-events','none');
 const path=document.createElementNS(ns,'path');
 let geometry=`M ${l.pad} 0 V ${l.h} M ${l.w-l.pad} 0 V ${l.h}`;
 if(axis===0){
   const top=Math.max(4,l.titleY-l.size),bottom=Math.min(l.h-4,l.titleBottom+l.size*.24);
   geometry=`M ${l.pad*.45} ${top} h 20 M ${l.pad*.45} ${top} V ${bottom} h 20 M ${l.w-l.pad*.45} ${top} h -20 M ${l.w-l.pad*.45} ${top} V ${bottom} h -20`;
 }
 path.setAttribute('d',geometry);path.setAttribute('fill','none');path.setAttribute('stroke-width','4');
 if(axis===2)path.setAttribute('stroke-dasharray','12 9');
 path.setAttribute('stroke','#ed532e');
 g.append(path);svg.append(g);
}
