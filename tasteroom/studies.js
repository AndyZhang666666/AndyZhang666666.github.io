import {editions} from './editions.js?v=6.1';
// Read-only studies. No calls to the preference engine or the export pipeline.
const $ = selector => document.querySelector(selector);
export const t = (zh,en) => document.documentElement.lang==='en'?en:zh;
export function translateStudy(){
  for(const el of document.querySelectorAll('[data-en]')){
    if(!el.dataset.zh)el.dataset.zh=el.innerHTML;
    el.innerHTML=t(el.dataset.zh,el.dataset.en);
  }
}

const typeNames={
  rational_sans:['无衬线体','Sans serif'],
  editorial_serif:['衬线体','Serif'],
  mono_tech:['等宽字体','Monospace']
};
const feels={
  ...Object.fromEntries(Object.entries(editions).map(([k,v])=>[k,v.feel])),
  swiss:['在路过的一瞬间读清重点','A clear headline at a glance'],
  deconstructed:['像一张打破常规的演出海报','The energy of a live gig'],
  editorial:['像翻开一本独立杂志','The opening spread of a magazine'],
  bauhaus:['让形状和色块先吸引视线','Bold shapes catch the eye first'],
  japanese:['让少量文字四周都透着空气','A few words with room to breathe'],
  risograph:['像从老影院带回来的印刷品','An old cinema print to take home']
};
export function mood(id){return t(...feels[id]);}
const prompts={
  typography:['哪一种字更衬这张海报？','Which type suits this poster?'],
  layoutDensity:['哪张读起来更从容？','Which gives the words room?'],
  alignment:['你的视线先落在哪里？','Where does your eye land first?'],
  colorMood:['哪张更能让你停下来？','Which catches your eye?'],
  decorElements:['拿走图形，还吸引你吗？','Does it work without the shapes?'],
  artDirection:['你更想转发哪张海报？','Which would you share?']
};
const insight={
  rational_sans:['笔画粗细比较均匀，末端干净。远一点看，标题的轮廓仍然很清楚。','Strokes have even weight and clean ends. Step back and check the silhouette.'],
  editorial_serif:['看笔画末端的小收笔，再看横竖的粗细变化。这样的细节也常见于书页。','Notice the little feet and changes in stroke weight, often seen in books.'],
  mono_tech:['看看数字和字母。每个占一样宽的位置，排成列时更容易对齐。','Compare letters and digits. Equal widths make columns easy to align.'],
  layoutDensity:['沿着纸边看标题和图形，边距改变了它们能用的空间，也可能改变换行。','Follow the margins. They change the space available to text and can change line breaks.'],
  alignment:['沿标题的起点或中心往下看。对齐给眼睛一条看不见的阅读路径。','Trace the start or centre of the headline. Alignment creates a reading path.'],
  colorMood:['眯起眼看第一眼注意到的区域。色块和纸面的反差会改变视觉重心。','Squint at the print. Contrast with the paper changes what you notice first.'],
  decorElements:['遮住图形再看标题。想想这次是图形帮你记住内容，还是文字本身已经够了。','Cover the graphic. Does it help you remember the message?'],
  artDirection:['这次一起换了图形、位置和配色。喜欢整张，还不能说明你偏爱其中某一项。','Shape, position and colour changed together. This choice only tells us about the whole layout.']
};
const labels={...Object.fromEntries(Object.entries(editions).map(([k,v])=>[k,v.en])),compact:'Compact',balanced:'Balanced',airy:'Open',monochrome:'Monochrome',muted_warm:'Warm',high_contrast:'High contrast',centered:'Centred',strict_grid:'Grid',asymmetric:'Offset',none:'No ornament',minimal_lines:'Lines',bold_shapes:'Shapes',swiss:'Swiss',bauhaus:'Bauhaus',editorial:'Editorial',deconstructed:'Deconstructed',japanese:'Japanese minimal',risograph:'Two-ink',free:'Custom'};
export function valueName(value,zh){return typeNames[value]?t(...typeNames[value]):t(zh,labels[value]||zh);}
export function lessonTitle(d){return t(...prompts[d]);}
export function explain(d,v){return t(...insight[d==='typography'?v:d]);}

// Match the actual typeface and weight in the artwork. Use a real glyph from
// the current title, keeping private copy out of the DOM's markup parser.
export function specimen(holder,copy,variants) {
  const title=copy[1].replace(/<br\s*\/?>/gi,'');
  const letter=variants.some(v=>v.typography==='mono_tech')?'Mi':title.includes('美')?'美':title.match(/[\p{Letter}\p{Number}]/u)?.[0]||'Aa';
  const fonts={rational_sans:'Arial,Helvetica,"PingFang SC",sans-serif',editorial_serif:'Georgia,"Songti SC",serif',mono_tech:'"Courier New",monospace'};
  holder.replaceChildren(...variants.map((v,i)=>{
    const col=document.createElement('div'),glyph=document.createElement('span'),label=document.createElement('small');
    glyph.style.fontFamily=fonts[v.typography];
    glyph.style.fontWeight=['editorial','japanese'].includes(v.artDirection)?400:800;
    glyph.textContent=letter;label.textContent=i?'B':'A';
    col.append(label,glyph);return col;
  }));
}
export function studyDetail(comparison,copy){
  const holder=$('#lookCloser'),d=comparison.dimension;
  holder.replaceChildren();
  const toggle=document.createElement('button'),detail=document.createElement('div');
  toggle.type='button';toggle.setAttribute('aria-expanded','false');
  detail.hidden=true;detail.id='detailProof';toggle.setAttribute('aria-controls',detail.id);
  toggle.textContent=d==='typography'?t('没看出区别？放大看一眼 ＋','Magnify the letter ＋'):t('怎么看出差别？ ＋','Where should I look? ＋');
  toggle.onclick=()=>{
    detail.hidden=!detail.hidden;
    toggle.setAttribute('aria-expanded',String(!detail.hidden));
    toggle.textContent=detail.hidden?(d==='typography'?t('没看出区别？放大看一眼 ＋','Magnify the letter ＋'):t('怎么看出差别？ ＋','Where should I look? ＋')):t('收起提示 −','Hide detail −');
    if(!detail.hidden)detail.scrollIntoView({block:'nearest'});
  };
  if(d==='typography'){
    const swatch=document.createElement('div');swatch.className='magnified';
    specimen(swatch,copy,comparison.variants);detail.append(swatch);
    comparison.variants.forEach((variant,i)=>{
      const line=document.createElement('p');
      line.textContent=(i?'B  ·  ':'A  ·  ')+t(...typeNames[variant.typography])+'　'+explain(d,variant.typography);
      detail.append(line);
    });
  }else detail.textContent=explain(d);
  holder.append(toggle,detail);
}

export function profile(room,values,contexts){
  const root=$('#tastePortrait');
  const saved=room.memories.filter(m=>m.status==='active'&&m.type==='explicit'&&!m.id.startsWith('once_'));
  root.replaceChildren();
  for(const scope of ['global','personal','work']){
    const rules=saved.filter(m=>m.context===scope);
    if(!rules.length)continue;
    const line=document.createElement('p');
    const scene=t(contexts[scope],{personal:'Personal',work:'Work',global:'All scenes'}[scope]);
    line.textContent=scene+'  /  '+rules.map(m=>valueName(m.preference,values[m.dimension][m.preference])).join(' · ');
    root.append(line);
  }
}

// The practice print is self-contained, including its starting text and image.
// Practice can never replace the current document, its candidates or its rules.
export function setupPractice(){
  const dialog=$('#practice'),steps=[
    ['放大标题','Enlarge title','标题和时间拉开了字号差距。退后一点，还能一眼读出主题吗？','The headline is larger than the time. Can you spot the event from farther away?'],
    ['拉开间距','Add space','把时间和地点放成一组，给标题留一块空白。现在找时间容易吗？','Time and place now form a group. Is the date easier to find?'],
    ['减少颜色','Limit colours','只让日期保留强调色。你先看见标题，还是日期？','Only the date keeps its accent colour. What catches your eye first?']
  ];
  const enabled=new Set();
  function draw(changed){
    $('#practiceProofs').innerHTML=[false,true].map(live=>{
      const on=i=>live&&enabled.has(i);
      return `<figure><figcaption>${live?t('你的改稿','Your edit'):t('原稿','Original')}</figcaption>
      <div class="mini-print ${on(0)?'big':''} ${on(1)?'space':''} ${on(2)?'ink':''}">
        <span>FILM CLUB　 03</span><strong>${t('夏夜<br>放映会','Night<br>cinema')}</strong>
        <b>08.16　19:30</b><em>${t('河岸草坪 · 自由入场','Riverside · Free entry')}</em>
      </div></figure>`;
    }).join('');
    [...$('#practiceSteps').children].forEach((b,i)=>{b.textContent=(enabled.has(i)?'✓ ':'')+t(steps[i][0],steps[i][1]);b.setAttribute('aria-pressed',String(enabled.has(i)));});
    $('#practiceNote').textContent=(enabled.size===3?t('三步完成。逐个撤掉再看，哪一步影响最大？','Undo each change. Which mattered most?'):changed!==undefined&&enabled.has(changed)?t(...steps[changed].slice(2)):t('试着调整右边的海报。再点一次撤回，不影响你的画布。','Change the right poster. Tap again to undo. Your work stays untouched.'));
  }
  steps.forEach((_,i)=>{
    const btn=document.createElement('button');btn.type='button';
    btn.onclick=()=>{if(enabled.has(i))enabled.delete(i);else enabled.add(i);draw(i);};
    $('#practiceSteps').append(btn);
  });
  $('#practiceReset').onclick=()=>{enabled.clear();draw();};
  $('#openPractice').onclick=()=>{draw();dialog.showModal();};
}

// A transparent print study, never added to the poster SVG.
export function setupInk(){
  const slider=$('#inkOffset'),dialog=$('#inkStudy');
  function draw(){
    const distance=Number(slider.value);
    $('#inkDisc').setAttribute('cx',String(94+distance));
    $('#inkResult').textContent=distance>=128?t('两种颜色分开了。向左拖，让两层油墨相遇。','Two separate colours. Slide left until they meet.'):
      distance===0?t('完全重合了。往右拖一点，让三块颜色同时出现。','The discs coincide. Move slightly right to see three regions.'):
      t('中间的深色来自两层颜色的重叠。这里只用了蓝和红。','The dark centre comes from the overlap. Only red and blue are used.');
  }
  slider.oninput=draw;
  $('#tryInk').onclick=()=>{slider.value='142';draw();dialog.showModal();slider.focus();};
}
