(()=>{
'use strict';
const $=id=>document.getElementById(id),cn=$('engine'),panel=$('panel'),range=$('range');
const icons={
 play:'M7 4L20 12 7 20Z',pause:'M8 5V19M16 5V19',
 next:'M5 5L15 12 5 19ZM19 5V19',prev:'M19 5L9 12 19 19ZM5 5V19',
 plus:'M4 12H20M12 4V20',minus:'M4 12H20',close:'M6 6L18 18M18 6L6 18',
 reset:'M4 11a8 8 0 1 1 2 7M4 5V11H10',
 expand:'M9 4H4V9M15 4H20V9M4 15V20H9M20 15V20H15',
 arrow:'M4 12H20M14 6L20 12 14 18',share:'M12 15V3M7 8L12 3 17 8M5 11H3V21H21V11H19',
 tags:'M3 4H12L21 13 13 21 3 11ZM9 8A1 1 0 1 1 7 8 1 1 0 1 1 9 8',
 target:'M21 12A9 9 0 1 0 12 21 9 9 0 0 0 21 12M17 12A5 5 0 1 0 12 17 5 5 0 0 0 17 12M12 12L21 3',
 info:'M22 12A10 10 0 1 0 12 22 10 10 0 0 0 22 12M12 11V17M12 7V7.4',
 hand:'M7 12V5a1.5 1.5 0 0 1 3 0V10 3a1.5 1.5 0 0 1 3 0V10 4a1.5 1.5 0 0 1 3 0V11 7a1.5 1.5 0 0 1 3 0V15Q19 22 13 22H11Q8 22 6 18L2 12Q2 9 5 11L7 13Z',
 git:'M8 21V18Q4 19 3 16M16 21V18Q16 16 15 15C21 14 22 9 19 6L19 2 15 4Q12 3 9 4L5 2V6C2 9 3 14 9 15Q8 16 8 18'
};
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path '+(n==='play'?'fill="currentColor" ':'')+'d="'+icons[n]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const names=['整机','拆解','曲轴','配气','进气','点火','单缸','换挡'];
// yaw, pitch, pivot height, vertical span, distance, minimum fit aspect
const views=[[32,27,.098,.79,1.72,1.25],[33,22,.19,1.38,2.95,1.35],[46,20,.066,.53,1.38,1.43],[48,37,.152,.72,1.5,1.35],[24,79,.27,.51,1.48,1.1],[13,63,.032,.585,1.6,1.04],[12,7,.11,.444,1.1,1.02],[39,19,.052,.508,1.5,1.30]];
const order=[1,5,4,8,7,2,6,3],strokes=['做功','排气','进气','压缩'];
const groups=['','曲轴','活塞与连杆','曲轴箱','气缸盖','配气机构','进气系统','正时传动'];
const state={mode:0,angle:0,playing:false,speed:1,dir:1,sel:0,solo:false,alt:false,quiz:false,tags:true};
const narrow=()=>matchMedia('(max-width:760px) and (orientation:portrait), (max-width:560px)').matches;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let engine,quality='',busy=false,saved,challenge,frame=0,last=0,noteTimer,raw;
function note(txt){clearTimeout(noteTimer);$('toast').textContent=txt;$('toast').hidden=false;noteTimer=setTimeout(()=>$('toast').hidden=true,2350)}
function describe(i){return window.parts[engine.keys[i].replace(/\d+$/,'')]}
function reset(){
 const v=state.view=views[state.mode];
 Object.assign(state,{yaw:v[0],pitch:v[1],zoom:1});
 if(state.mode===2&&state.alt)Object.assign(state,{yaw:0,pitch:0,zoom:1});
 if(state.solo)Object.assign(state,{yaw:35,pitch:23,zoom:1});
 request()
}
function play(on){
 animator=null;
 if(on&&state.mode===7){
  if(transmission.rpm>=8400)transmission.rpm=3800;
  transmission.shifted=false
 }
 state.playing=!!on;last=0;
 $('play').innerHTML=icon(on?'pause':'play');$('play').setAttribute('aria-label',on?'暂停':'播放');
 request()
}
function seek(x){play(false);if(state.mode===7){transmission.shifted=false;transmission.rpm=clamp(x,2000,8400);request();return}state.angle=clamp(x,0,+range.max);request()}
function change(m,start=true){
 saved=null;
 Object.assign(state,{mode:m,angle:[0,0,10,120,20,0,90,45][m],alt:false,sel:0,solo:false,dir:1,quiz:false});
 challenge=null;reset();if(m===7)transmission={gear:2,rpm:8400,manual:false};paint();play(start&&!reduce&&m!==0&&m!==7)
}
function btn(action,text,secondary=false){return '<button class="'+(secondary?'ghost':'primary')+'" data-act="'+action+'">'+text+'</button>'}
function heading(kicker,title,sub='',kind=''){return '<div class="kicker">'+kicker+'</div><h1 class="'+kind+'">'+title+'</h1>'+(sub?'<div class="subtitle">'+sub+'</div>':'')}
const explain=t=>'<p class="explain">'+t+'</p>';
const row=(k,v)=>'<div><span>'+k+'</span><b>'+v+'</b></div>';
const stats=(...items)=>'<div class="readout">'+items.map(x=>row(...x)).join('')+'</div>';
const actions=(...controls)=>'<div class="panelbtns">'+controls.join('')+'</div>';
// E9x transmission ratios from BMW ST1402 (p.43) and ST709. The
// final drive and wheel radius cancel at constant road speed.
const boxes=[[4.780,3.056,2.153,1.678,1.390,1.203,1],[4.055,2.396,1.582,1.192,1,.872]];
let transmission={gear:2,rpm:8400,manual:false};
function ratios(){return boxes[+transmission.manual]}
function shiftPanel(){
 const {manual,gear}=transmission;
 return heading('07  /  '+(manual?'6MT':'M DCT'),'升挡之后','','smalltitle')+
  '<div id="gears">'+ratios().slice(1).map((_,i)=>'<button data-gear="'+(i+1)+'" aria-pressed="'+(i+1===gear)+'">'+(i+1)+'→'+(i+2)+'</button>').join('')+'</div>'+
  '<div class="gauge"><strong id="rpms"></strong><span> rpm</span><div class="bars"><div id="downbar"></div><div id="upbar"></div></div></div>'+
  '<p class="explain" id="shiftText"></p><small class="caption" id="math"></small>'+
  actions(btn('run','重新拉转'),btn('shift','现在升挡'),btn('box',manual?'换双离合':'换手动挡',true))
}
function updateBox(){
 const {gear,rpm,manual,shifted}=transmission,box=ratios(),x=Math.round(rpm),y=Math.round(x*box[gear]/box[gear-1]);
 range.value=x;range.style.setProperty('--progress',((x-2000)/64)+'%');$('value').textContent=x+' rpm';
 if(!$('rpms'))return;
 const ctrl=panel.querySelector('[data-act=shift]');
 ctrl.disabled=!!shifted;ctrl.textContent=shifted?'已升入 '+(gear+1)+' 挡':'现在升挡';
 $('track').textContent=state.playing?'拉转中 · 转速示意':shifted?'本次升挡转速':'升挡前转速';
 $('rpms').textContent=x.toLocaleString('en-US')+' → '+y.toLocaleString('en-US');
 $('upbar').style.width=x/84+'%';$('downbar').style.width=y/84+'%';
 $('math').textContent='车速不变 · '+x+' × '+box[gear].toFixed(3)+' ÷ '+box[gear-1].toFixed(3);
 $('shiftText').textContent=shifted?('升挡后 '+y+' 转。'+(Math.abs(y-6000)<50?'离六千转不到 50 转，漂亮！':'距目标相差 '+Math.abs(y-6000)+' 转。')+'拖动滑杆或切换齿比，再试一次。'):state.playing?'看准时机点「现在升挡」，试试让下一挡刚好落在 6,000 转。':
  (Math.abs(y-6000)<50?'正好落在六千转附近。':'升入 '+(gear+1)+' 挡，'+(y>6000?'比 6,000 转高 ':'离 6,000 转还差 ')+Math.abs(y-6000)+' 转。')+
  (x===8400&&y<6000?'这一挡拉到上限也够不到，试试下一组齿比。':'拖动滑杆或重新拉转，试试能否落在 6,000 转。')
}
function renderPanel(){
 const {mode:m,sel,solo,alt}=state;
 panel.dataset.kind=challenge?'game':sel?'part':m?'view':'overview';
 if(challenge)return questionPanel();
 if(sel){
  const [name,info]=describe(sel),n=engine.keys.filter(k=>k===engine.keys[sel]).length;
  return heading(groups[engine.group[sel]]+' / '+(solo?'单件':'定位'),name,'','smalltitle')+explain(info)+
   stats(['模型中同形件',n+' 件'],['节点编号',String(sel).padStart(3,'0')])+
   actions(btn('isolate',solo?'装回原位':'单独查看'),btn('back','返回'+names[m],true))
 }
 switch(m){
  case 0:return heading('BMW M3  /  E92','S65B40','4.0 L 自然吸气 V8','hero')+
   explain('八个气缸，共用一根十字曲轴。拆开这台 V8，看看每转过 90°，是哪一个活塞接过了下一棒。')+
   stats(['最大功率','420 PS @ 8,300 rpm'],['峰值扭矩','400 N·m @ 3,900 rpm'],['最高转速','8,400 rpm'])+
   actions(btn('explode','拆开发动机 '+icon('arrow')));
  case 1:return heading('01  /  EXPLODED VIEW','分层拆解')+explain('拖动下方滑杆，把两侧缸盖从缸体上移开。点一下露出来的零件，可以取出来单独看。')+
    stats(['气缸夹角','90°'],['气缸中心距','98 mm'])+actions(btn('apart','完全拆开'),btn('assemble','合回去',true));
  case 2:return heading('02  /  CRANKSHAFT','十字曲轴')+explain(alt?'编号 1 到 4 标出四个曲柄销的中心，沿曲轴从前往后数。连起相对的两点，就能看见旋转的十字。':'两列气缸各伸出一根连杆，并排装在同一个曲柄销上。切到轴端视角，看看「十字」藏在哪儿。')+
    stats(['缸径','92 mm'],['行程','75.2 mm'],['曲柄半径','37.6 mm'])+actions(btn('alt',alt?'装回活塞连杆':'从轴端看'),btn('fire','看点火',true));
  case 3:return heading('03  /  VALVETRAIN','四根凸轮轴')+explain('凸轮转到凸起的一面，气门向下打开。曲轴每转两圈，凸轮轴只转一圈。拖一下滑杆，看两者相差多少。')+
    stats(['曲轴转角','<span id="crank"></span>'],['凸轮轴转角','<span id="cam"></span>'],['气门总数','32'])+actions(btn('single','只看一缸 '+icon('arrow')));
  case 4:return heading('04  /  INTAKE','八个节气门')+explain('每个气缸都有自己的节气门。拖动滑杆，让八块金色蝶板一起转动，看看空气从哪里进去。')+
    stats(['模型蝶板角度','<span id="throttle"></span>'],['联动方式','两列 × 四缸'])+actions(btn('open','开到最大'),btn('alt',alt?'移去喇叭口':'装上喇叭口',true));
  case 5:return heading('05  /  FIRING ORDER','点火顺序')+explain('曲轴转两圈，八个气缸各做功一次。点下面的缸号，跳到它开始做功的上止点。橙色标记最近点火的活塞。')+
    '<div id="order">'+order.map((n,k)=>'<button data-angle="'+k*90+'" aria-label="第'+n+'缸">'+n+'</button>').join('')+'</div><small class="caption" id="fireInfo"></small>'+
    actions(btn('step','下一缸 '+icon('arrow')),btn('single','单缸慢放',true));
  case 7:return shiftPanel();
  case 6:return heading('06  /  CYLINDER 01','一缸的两圈')+
    '<div class="strokes">'+strokes.map((s,k)=>'<button data-angle="'+(k*180+90)+'">'+s+'</button>').join('')+'</div><p class="explain" id="strokeInfo"></p>'+
    stats(['进气门升程示意','<span id="inlet"></span>'],['排气门升程示意','<span id="outlet"></span>'])+actions(btn('late','进气门晚关'),btn('fire','回到八缸',true))
 }
}
function paint(){
 const {mode:m,quiz}=state;
 document.body.classList.toggle('quizactive',quiz);
 $('quiz').innerHTML=icon('target')+(quiz?'退出':'挑战');
 [...$('views').children].forEach((el,i)=>el.setAttribute('aria-pressed',!quiz&&i===m));
 $('tags').setAttribute('aria-pressed',state.tags);$('tags').disabled=!!(quiz||state.sel);
 panel.innerHTML=renderPanel();panel.scrollTop=0;
 const linear=m===1||m===4;range.min=m===7?2000:0;range.max=m===7?8400:linear?100:720;
 $('prev').setAttribute('aria-label',m===7?'减少 100 转':'上一步');
 $('next').setAttribute('aria-label',m===7?'增加 100 转':'下一步');
 $('track').textContent=m===1?'拆解进度':m===4?'蝶板行程':m===7?'升挡前转速':'曲轴转角';
 range.setAttribute('aria-label',$('track').textContent);
 $('ticks').innerHTML=(linear?[0,25,50,75,100]:[0,180,360,540,720]).map(x=>'<span>'+x+(linear?'%':'°')+'</span>').join('');
 $('tags').disabled=!!(quiz||state.sel||m===7);
 if(m===7)$('ticks').innerHTML=[2000,3600,5200,6800,8400].map(x=>'<span>'+x+'</span>').join('');
 rebuildLabels();request()
}
function inspect(id){
 if(!engine||challenge||!id||state.solo)return;
 play(false);state.sel=id;saved=[state.yaw,state.pitch,state.zoom];paint()
}
function restoreView(){if(saved)[state.yaw,state.pitch,state.zoom]=saved;else reset()}
function transition(x){
 play(false);
 const a=state.angle,start=performance.now();
 const tick=now=>{
  if(animator!==tick)return;
  const t=reduce?1:Math.min(1,(now-start)/Math.max(180,Math.abs(x-a)*19));
  state.angle=a+(x-a)*t*t*(3-2*t);request();
  if(t<1)requestAnimationFrame(tick);else animator=null
 };
 animator=tick;requestAnimationFrame(tick)
}
let animator=null;
panel.onclick=e=>{
 const el=e.target.closest('button');if(!el)return;
 const {act,angle,answer,gear}=el.dataset;
 if(gear){transmission.shifted=false;transmission.gear=+gear;paint();return}
 if(angle!==undefined)return seek(+angle);
 if(answer!==undefined)return guess(+answer);
 switch(act){
  case 'shift':play(false);transmission.shifted=true;paint();break;
  case 'run':transmission.rpm=3800;paint();play(true);break;
  case 'box':play(false);transmission.shifted=false;transmission.manual=!transmission.manual;transmission.gear=Math.min(transmission.gear,ratios().length-1);paint();break;
  case 'explode':change(1,false);transition(100);break;
  case 'apart':case 'open':transition(100);break;
  case 'assemble':transition(0);break;
  case 'alt':state.alt=!state.alt;reset();paint();break;
  case 'single':change(6);break;
  case 'late':seek(558);break;
  case 'fire':change(5);break;
  case 'step':seek((Math.floor(state.angle/90+1)*90)%720);break;
  case 'isolate':state.solo=!state.solo;if(state.solo){saved=[state.yaw,state.pitch,state.zoom];reset()}else restoreView();paint();break;
  case 'back':if(state.solo){state.solo=false;restoreView()}state.sel=0;paint();break;
  case 'again':game();break;
  case 'advance':advance();break;
  case 'done':quit();break;
 }
};

// Callouts follow the transformed centre of a real mesh on each frame.
const anchors=[
 [[232,0,.15],[331,1,.27],[484,0,.65]],
 [[136,0,.24],[243,1,.42],[133,0,.81]],
 [[45,0,.18],[94,1,.77],[44,1,.26]],
 [[221,0,.22],[248,1,.24],[615,0,.77]],
 [[234,0,.83],[350,1,.16]],[],
 [[148,0,.24],[143,1,.13],[50,1,.73]]
];
let pins=[];
function rebuildLabels(){
 $('labels').replaceChildren();$('lines').replaceChildren();pins=[];
 if(!engine||state.sel||challenge)return;
 if((state.mode===2&&state.alt)||state.mode===5){
  const shaft=state.mode===2;if(!state.tags&&!shaft)return;
  const ids=shaft?[23,28,33,38]:[45,56,67,78,89,100,111,122];
  if(shaft)$('lines').innerHTML='<path id="cross" stroke="#ffb16d" stroke-width="2.5" fill="none"/>';
  pins=ids.map((id,i)=>{
   const el=document.createElement('button');el.className='marker';el.textContent=i+1;
   el.setAttribute('aria-label',shaft?'曲柄销 '+(i+1):'跳到第 '+(i+1)+' 缸做功');
   el.onclick=()=>shaft?inspect(id):seek(order.indexOf(i+1)*90);
   $('labels').append(el);return {id,el}
  });
  return
 }
 if(!state.tags)return;
 const list=anchors[state.mode]||[];
 for(const [id,side,y] of list){
  const el=document.createElement('button');
  el.className='pin';el.textContent=describe(id)[0];el.onclick=()=>inspect(id);
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  const dot=document.createElementNS(path.namespaceURI,'circle');
  dot.setAttribute('fill','#ffa155');dot.setAttribute('r','3.6');dot.setAttribute('stroke','#181f24');
  $('lines').append(path,dot);$('labels').append(el);pins.push({id,side,y,el,path,dot})
 }
}
function positionLabels(){
 if(!pins.length)return;
 const mobile=narrow(),w=cn.clientWidth,h=cn.clientHeight;
 if(pins[0].el.className==='marker'){
  const shaft=state.mode===2;
  const points=pins.map(({id,el},i)=>{
   const [x,y]=engine.project(id);
   el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
   el.setAttribute('aria-pressed',shaft||state.active===i+1);
   el.hidden=x<12||x>w-12||y<12||y>h-12||!state.tags;
   return x+' '+y
  });
  if(shaft)$('cross').setAttribute('d',state.tags&&state.zoom<2.1?'M'+points[0]+'L'+points[3]+'M'+points[1]+'L'+points[2]:'');
  return
 }
 pins.forEach(({id,side,y,el,path,dot},index)=>{
  const [a,b]=engine.project(id),ew=el.offsetWidth||78,eh=el.offsetHeight||30;
  const hide=(mobile&&index===2)||(mobile&&h<265)||state.zoom>1.35||a<0||a>w||b<0||b>h||Math.abs(state.yaw-state.view[0])>65||Math.abs(state.pitch-state.view[1])>46;
  el.style.visibility=path.style.visibility=dot.style.visibility=hide?'hidden':'';
  if(hide)return;
  const left=side?w-ew-(mobile?14:40):(mobile?14:18),top=clamp(h*y-eh/2,mobile?49:6,h-eh-12);
  el.style.transform='translate('+left+'px,'+top+'px)';
  const x=left+(side?0:ew),k=top+eh/2;
  path.setAttribute('d','M'+x+' '+k+'H'+(x+(side?-1:1)*Math.min(32,Math.abs(a-x)*.34))+'L'+a+' '+b);
  dot.setAttribute('cx',a);dot.setAttribute('cy',b)
 })
}
const hints=['燃气推动活塞下行，连杆带动曲轴。注意这一圈结束时，活塞会回到同样的高度，但气门状态已经变了。','活塞向上走，把废气从打开的排气门推出。橙色表示有升程的气门。','进气门打开，活塞下行。空气经节气门和进气道进入气缸。','活塞再次上行，压缩混合气。接近上止点，火花塞点火，下一轮做功即将开始。'];
function update(){
 if(state.mode===7){updateBox();return}
 const z=Math.round(state.angle),pct=z*100/+range.max;
 range.value=z;range.style.setProperty('--progress',pct+'%');
 $('value').textContent=z+(+range.max===100?'%':'°');
 if(state.sel||challenge)return;
 if($('cam')){$('cam').textContent=(z/2)+'°';$('crank').textContent=z+'°'}
 if($('throttle'))$('throttle').textContent=(9+.78*z).toFixed(1)+'°';
 const a=Math.floor(z/90)%8;
 if($('order')){
  [...$('order').children].forEach((el,i)=>el.setAttribute('aria-pressed',i===a));
  $('fireInfo').textContent='第 '+order[a]+' 缸 → 第 '+order[(a+1)%8]+' 缸　·　按上止点示意'
 }
 if($('strokeInfo')&&engine){
  const k=Math.floor(a/2);
  [...document.querySelectorAll('.strokes button')].forEach((el,i)=>el.setAttribute('aria-pressed',i===k));
  const hint=z>540&&engine.lift(138)>.15?'活塞已经开始上行，进气门还没关严。高转速时，利用气流惯性，空气还能继续涌入气缸。':hints[k];
  if($('strokeInfo').textContent!==hint)$('strokeInfo').textContent=hint;
  $('inlet').textContent=engine.lift(138).toFixed(1)+' mm';
  $('outlet').textContent=engine.lift(148).toFixed(1)+' mm'
 }
}
function request(){if(!frame)frame=requestAnimationFrame(draw)}
function draw(now){
 frame=0;
 if(state.playing&&engine&&!document.hidden){
  const dt=last?clamp(now-last,0,100)*.001:0;
  last=now;
  if(state.mode===7){
   transmission.rpm=Math.min(8400,transmission.rpm+dt*state.speed*1450);
   state.angle=(state.angle+dt*transmission.rpm*.026*state.speed)%720;
   if(transmission.rpm===8400){play(false);note('已到 8,400 转上限')}
  }else{
  const rate=[90,25,90,90,34,75,64][state.mode];
  let a=state.angle+dt*rate*state.dir*state.speed;
  if(+range.max===100){
   if(a>=100||a<=0){state.dir=a>=100?-1:1;a=clamp(a,0,100)}
  }else a=a%720;
  state.angle=a}
  request()
 }
 state.active=order[Math.floor(Math.round(state.angle)/90)%8];
 if(engine){engine.render(state);positionLabels()}
 update()
}
const deck=[
 [2,45,50,23],[2,50,47,45],[4,231,230,242],[3,615,221,140],[6,140,141,50],
 [0,232,484,133],[6,137,50,140],[3,329,148,244],[1,133,244,243],[4,350,138,231],
 [6,141,140,137],[2,44,45,23],[0,615,232,351]
];
function shuffle(rows){
 const a=rows.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a
}
let previous;
function game(){
 if(!engine)return note('模型还在装配中');
 if(!challenge)previous={...state};
 const seen=new Set();
 const data=shuffle(deck).filter(r=>{const name=describe(r[1])[0];if(seen.has(name))return false;seen.add(name);return true}).slice(0,5);
 challenge={data,score:0,idx:-1};advance()
}
function advance(){
 const g=challenge;g.idx++;g.answer=null;
 if(g.idx<5){
  const [m,part,b,c]=g.data[g.idx];g.choices=shuffle([part,b,c]);
  Object.assign(state,{mode:m,alt:false,sel:part,solo:true,quiz:true,angle:m===1?85:0,dir:1});
  reset();play(false)
 }else{state.solo=false;state.sel=0;state.mode=0;reset()}
 paint()
}
function guess(id){
 const g=challenge;if(!g||g.answer)return;
 g.answer=id;if(id===state.sel)g.score++;
 state.solo=false;play(false);reset();
 if(state.sel===44)state.yaw=145;
 if(state.sel===45)state.yaw=-12;
 paint()
}
function questionPanel(){
 const {idx,score,answer,choices}=challenge;
 if(idx===5)return heading('零件挑战  /  完成',score+' / 5',score===5?'五个零件，全认对了。':'再转一个角度，试试下一组。')+actions(btn('again','再来一轮'),btn('done','回到模型',true));
 const title=heading('零件挑战  /  0'+(idx+1)+'  ·  05',answer?(answer===state.sel?'答对了':'这是'+describe(state.sel)[0]):'这是哪个零件？','','smalltitle');
 if(answer)return title+explain((answer===state.sel?describe(state.sel)[0]+'｜':'')+describe(state.sel)[1])+actions(btn('advance',idx===4?'查看成绩':'下一题 '+icon('arrow')));
 return title+explain('转动这件零件，猜猜它装在哪儿。')+'<div class="choices">'+choices.map(id=>'<button class="ghost" data-answer="'+id+'">'+describe(id)[0]+'</button>').join('')+'</div>'
}
function quit(){Object.assign(state,previous);challenge=null;paint();play(state.playing)}
$('quiz').onclick=()=>challenge?quit():game();
$('views').innerHTML=names.map((name,i)=>'<button data-mode="'+i+'">'+name+'</button>').join('');
$('views').onclick=e=>{const n=e.target.dataset.mode;if(n!==undefined)change(+n)};
range.oninput=()=>seek(+range.value);
function step(sign){if(state.mode===7)return seek(transmission.rpm+sign*100);const d=+range.max===100?5:state.mode===5?90:state.mode===6?180:15;
 let x=state.angle+sign*d;if(+range.max===720&&x>720)x-=720;if(+range.max===720&&x<0)x+=720;seek(x)}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('play').onclick=()=>play(!state.playing);
$('speed').onclick=()=>{
 const speeds=[.25,.5,1,2];
 state.speed=speeds[(speeds.indexOf(state.speed)+1)%4];
 $('speed').textContent=state.speed+'×'
};
$('tags').onclick=()=>{state.tags=!state.tags;paint()};
$('home').onclick=reset;
function scale(n){state.zoom=clamp(n,.42,5);request()}
$('plus').onclick=()=>scale(state.zoom*1.2);
$('minus').onclick=()=>scale(state.zoom/1.2);
cn.onwheel=e=>{e.preventDefault();scale(state.zoom*Math.exp(-clamp(e.deltaY,-200,200)*.002))};
const fingers=new Map();
let origin=null,dist=0;
function spread(){const [a,b]=fingers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
function rotate(dx,dy){
 state.yaw-=dx;state.pitch=clamp(state.pitch+dy,-89,89);request()
}
cn.onpointerdown=e=>{
 if(e.button!==0)return;
 cn.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);
 origin=fingers.size===1?[e.clientX,e.clientY]:null;if(fingers.size===2)dist=spread()
};
cn.onpointermove=e=>{
 const v=fingers.get(e.pointerId);if(!v)return;
 const x=e.clientX,y=e.clientY;
 fingers.set(e.pointerId,[x,y]);
 if(fingers.size===1){
  if(origin&&Math.hypot(x-origin[0],y-origin[1])>5)origin=null;
  if(!origin)rotate((x-v[0])*.39,(y-v[1])*.39)
 }else if(fingers.size===2){
  const d=spread();if(dist&&d)scale(state.zoom*d/dist);dist=d
 }
};
cn.onpointerup=e=>{
 if(origin&&engine&&!state.solo&&!challenge&&fingers.has(e.pointerId)){
  const r=cn.getBoundingClientRect();
  const id=engine.render(state,[e.clientX-r.left,e.clientY-r.top]);
  if(id)inspect(id);else if(state.sel){state.sel=0;paint()}
 }
 fingers.delete(e.pointerId);origin=null
};
cn.onpointercancel=cn.onlostpointercapture=e=>{fingers.delete(e.pointerId);origin=null};
document.addEventListener('keydown',e=>{
 if($('dialog').open||e.target.matches('input,button,a'))return;
 const fn={ArrowLeft:()=>rotate(8,0),ArrowRight:()=>rotate(-8,0),ArrowUp:()=>rotate(0,6),ArrowDown:()=>rotate(0,-6),' ':$('play').onclick,'+':$('plus').onclick,'-':$('minus').onclick,r:reset,Escape:()=>{if(challenge)quit();else if(state.sel)panel.querySelector('[data-act=back]').click()}};
 if(Object.hasOwn(fn,e.key)){fn[e.key]();e.preventDefault()}
});
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{note('当前浏览器未开启全屏')}};
document.addEventListener('visibilitychange',()=>{last=0;request()});
new ResizeObserver(request).observe(cn);
const baseURL='https://andyzhang666666.github.io/s65-lab/';
function shareURL(){
 const s=challenge?previous:state;
 if(s.mode===7)return baseURL+'#7,'+[s.angle.toFixed(1),s.yaw.toFixed(1),s.pitch.toFixed(1),s.zoom.toFixed(3),0,s.sel,+s.solo,+s.tags,+transmission.manual,transmission.gear,Math.round(transmission.rpm)].join(',');
 return baseURL+'#'+[s.mode,Math.round(s.angle),s.yaw.toFixed(1),s.pitch.toFixed(1),s.zoom.toFixed(3),+s.alt,s.sel,+s.solo,+s.tags].join(',')
}
function applyURL(){
 const v=location.hash.slice(1).split(',').map(Number);
 const valid=(v.length===9||v.length===12&&v[0]===7)&&v.every(Number.isFinite)&&Number.isInteger(v[0])&&!!views[v[0]];
 change(valid?v[0]:0,false);
 if(!valid)return;
 const [m,a,y,p,z,t,id,alone,labels]=v;
 const sel=engine?.keys[id]&&Number.isInteger(id)&&id>=8?id:0;
 Object.assign(state,{angle:clamp(a,0,m===7?720:+range.max),yaw:clamp(y,-36000,36000),pitch:clamp(p,-89,89),zoom:clamp(z,.42,5),alt:!!t,sel,solo:!!(sel&&alone),tags:!!labels});
 if(m===7&&v.length===12){
  transmission.manual=!!v[9];transmission.gear=clamp(Math.round(v[10]),1,ratios().length-1);transmission.rpm=clamp(v[11],2000,8400);
 }
 saved=null;paint()
}
function dialog(markup){
 $('body').innerHTML=markup;if(!$('dialog').open)$('dialog').showModal()
}
$('exit').onclick=()=>$('dialog').close();
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog'))$('dialog').close()});
$('share').onclick=async()=>{
 const url=shareURL();
 try{await navigator.clipboard.writeText(url);note('已复制当前视角的链接')}
 catch{dialog('<h2>分享这个视角</h2><p>复制链接，对方打开后就能看到这个位置和角度。</p><input id="address" aria-label="分享链接" readonly>');$('address').value=url;$('address').select()}
};
function about(){
 const high=quality==='s65';
 dialog('<div class="kicker">S65B40  /  E92 M3</div><h2>六千转之后</h2><p>单指拖动旋转，双指捏合缩放，轻点一个零件查看说明。用滑杆停在任意角度，右上角可以分享当前视角。</p>'+
 '<p>本模型为独立重建的机械运动示意，包含 45 种网格、609 个实例。缸盖、链条、配重与气门运动等经过简化，部分壳体和附件已移除。点火顺序以做功上止点表示，动画按慢速演示。未使用 BMW 原厂 CAD，不适用于维修和工程测量。</p>'+
 '<p>「换挡」按 E92 M3 原车齿比计算，假定车速不变、离合器完全接合。拉转速度与模型动画仅为演示。</p>'+
 '<p>当前画质　<b>'+(quality?(high?'精细版 · 296 万面':'轻量版 · 60 万面'):'加载中')+'</b></p>'+
 '<div class="panelbtns">'+btn('download','下载精细 GLB')+btn('quality',high?'切换轻量版':'切换精细版',true)+'</div>'+
 '<p><a href="'+$('github').href+'" target="_blank" rel="noopener">GitHub 源码与资料 ↗</a>　代码 MIT<br>模型 © AndyZhang666666 · <a href="https://creativecommons.org/licenses/by/4.0/deed.zh-hans" target="_blank" rel="noopener">CC BY 4.0 ↗</a></p>');
 $('body').querySelector('[data-act=quality]').onclick=()=>{$('dialog').close();load(high?'lite':'s65')};
 const button=$('body').querySelector('[data-act=download]');
 button.onclick=async()=>{
  button.disabled=true;button.textContent='准备模型…';
  try{
   const data=high&&raw?raw:await read('s65');
   const a=document.createElement('a');a.download='S65B40.glb';
   a.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}));document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000);button.textContent='再次下载 GLB'
  }catch{button.textContent='请重试下载'}finally{button.disabled=false}
 }
}
$('brand').onclick=$('about').onclick=about;
async function read(name){
 let data;
 if(window.bundled){
  const bin=atob(window.bundled[name]);const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);data=bytes.buffer
 }else{
  const r=await fetch('assets/'+name+'.glb.gz');
  if(!r.ok)throw Error('HTTP '+r.status);
  data=await r.arrayBuffer()
 }
 if(new Uint8Array(data)[0]===31)
  data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const view=new DataView(data);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(8,true)!==data.byteLength)throw Error('Invalid GLB');
 return data
}
async function load(name){
 if(busy)return;busy=true;
 const msg=$('loading');msg.hidden=false;msg.textContent=(name==='lite'?'装配轻量模型…':'装配精细模型…');
 const first=!engine;
 try{
  const data=await read(name),next=buildEngine(cn,data);
  if(engine)engine.dispose();
  engine=next;quality=name;raw=data;
  if(first)applyURL();else{paint();note(name==='s65'?'已切换精细版':'已切换轻量版')}
  cancelAnimationFrame(frame);frame=0;draw(performance.now());msg.hidden=true;$('poster').hidden=true;
 }catch(err){
  console.error(err);
  if(!engine&&name==='s65'){busy=false;return load('lite')}
  if(!engine){msg.innerHTML='模型未能加载，请用支持 WebGL 2 的新版浏览器打开。<br><button class="ghost" id="retry">重新载入</button>　<button class="ghost" id="help">下载与说明</button>';$('retry').onclick=()=>location.reload();$('help').onclick=about}
  else{msg.hidden=true;note('无法切换画质，请稍后重试')}
 }finally{busy=false}
}
cn.addEventListener('webglcontextlost',e=>{e.preventDefault();play(false);$('poster').hidden=false;$('loading').hidden=false;$('loading').textContent='图形渲染已中断，正在等待恢复…'});
cn.addEventListener('webglcontextrestored',()=>{engine=null;load('lite')});
window.addEventListener('hashchange',applyURL);
change(0,false);load(narrow()||matchMedia('(pointer:coarse)').matches||navigator.connection?.saveData?'lite':'s65')
})();
