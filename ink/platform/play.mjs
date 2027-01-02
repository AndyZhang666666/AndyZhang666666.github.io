import {mailScene,signalScene,snapScene,nightScene,grid,tileXY} from './scenes.mjs'
import {clip,flight,mailRoutes,switches,trace,rotate,par,startRails,cameraAngles,cameraFocus,imageScore,markets,costs,boxes,prepCost,marketGoal,till,profitStars} from './rules.mjs'
import {printPhoto} from './prizes.mjs'

const {abs,round,min}=Math
const message='<p class="mid-msg" role="status" aria-live="polite"></p>'
const cash=v=>(v<0?'−':'')+'¥'+abs(v)
const set=(el,txt)=>{if(el.textContent!==txt)el.textContent=txt}
function action(key,e,go){
 if(key!==' '&&key!=='Enter')return false
 if(e.target.matches('button')&&!e.target.classList.contains('mid-go'))return false
 if(!e.repeat)go()
 return true
}
function busy(el,value){
 el.setAttribute('aria-disabled',String(value))
}
function change(g,s,phase,live=false){
 s.phase=phase;g.state(phase)
 g.rate(live?50:g.reduced()?0:phase==='won'?16:18)
 g.refresh()
}
export function airMail(g){
 const {t,setup,$,animate,btn,cv,p,sky,level,sound,keys,finish}=g
 const track=mailRoutes[level],s={level,angle:track.aim,elapsed:0,phase:'ready'}
 const step=.5
 setup(t('让纸飞机飞进红色邮筒。','Land the plane in the red postbox.'),
  t('拖动天空或按 ← → 调角度，空格投递。','Drag the sky or use ← →. Space to launch.'),
  t('纸飞机从左下方起飞，金星标出理想航线。','The plane starts at lower left. The gold star marks the ideal trajectory.'),
  '<div class="mid-adjust"><label for="pitch">'+t('仰角','Angle')+' <output for="pitch"></output></label>'+
  '<div class="mid-dial">'+btn('data-notches="-1" aria-label="'+t('降低半度','Down half a degree')+'"','−')+'<input id="pitch" type="range" min="26" max="49" step=".5">'+btn('data-notches="1" aria-label="'+t('抬高半度','Up half a degree')+'"','+')+'</div>'+
  btn('data-throw',t('投递','Launch')+' ↗','mid-go')+'</div>'+message)
 const slider=$('#pitch'),send=$('[data-throw]'),note=$('.mid-msg')
 g.overlay.innerHTML='<span class="mid-wind">'+(track.wind>0?'→ '+t('顺风','Tailwind'):'← '+t('逆风','Headwind'))+' '+abs(track.wind)+'</span>'
 const canAim=()=>s.phase==='ready'||s.phase==='miss'
 function target(v){
  if(!canAim())return
  const angle=clip(round(v/step)*step,26,49)
  if(s.angle!==angle)sound.tick(.016,.035)
  if(s.phase==='miss'){s.old=s.path;s.phase='ready';g.state('ready')}
  s.angle=angle;slider.value=String(angle);$('output').textContent=angle.toFixed(1)+'°'
  s.path=flight(level,angle)
  note.textContent=s.old?t('淡线是上次航迹。把新航迹对准金星。','Your last path is grey. Aim the dots at the star.'):t('把虚线对准金星，再试投。落在邮筒正中能多拿一颗星。','Aim the dots at the star. A bullseye earns another star.')
  send.textContent=t('投递','Launch')+' ↗';g.refresh()
 }
 function end(){
  const f=s.path,above=f.offset<0,delta=abs(round(f.offset))
  slider.disabled=false
  busy(send,false)
  if(!f.stars){
   sound.tick(.115,.11)
   note.textContent=t((above?'飞高了 ':'低了 ')+delta+' 格，试试'+(above?'压低':'抬高')+'仰角。',delta+' px too '+(above?'high. Lower the angle.':'low. Raise the angle.'))
   send.textContent=t('再投','Retry')+' ↗'
   change(g,s,'miss')
  }else{
   change(g,s,'won')
   const scoreLine=t(f.bonus?'收到了途中那枚金星。':'擦过了途中的金星。',f.bonus?'You got the star. ':'You missed the star. ')
   const last=s.old
   const compare=last?
    t((last.angle>s.angle?'压低':'抬高')+abs(last.angle-s.angle).toFixed(1)+'°，落点误差从 '+abs(round(last.offset))+' 格缩到 '+delta+' 格。',
      'From '+last.angle.toFixed(1)+'° to '+s.angle.toFixed(1)+'° · the miss shrank from '+abs(round(last.offset))+' px to '+delta+' px.'):
    t('落点距中心 '+delta+' 格。'+(f.stars===3?'一投即中，换个风向再来一封。':'试着穿过金星，落点距中心不超过 4 格就能拿到三星。'),
      'You landed '+delta+' px from centre. '+(f.stars===3?'First try! Try a different wind.':'Catch the star and finish within 4 px for three stars.'))
   finish(f.stars,t('成功投递 · ','Delivered · ')+s.angle.toFixed(1)+'°',scoreLine+compare)
  }
 }
 function launch(){
  if(!canAim())return
  s.elapsed=0;slider.disabled=true;sound.tick(.14,.16)
  send.textContent=t('飞行中…','Flying…');busy(send,true)
  note.textContent=t('看看落点和预想差多少。','Watch where your plane lands.')
  change(g,s,'flying',true)
  if(g.reduced()){s.elapsed=s.path.duration;end()}
 }
 slider.oninput=()=>target(+slider.value)
 for(const b of g.$$('[data-notches]'))b.onclick=()=>target(s.angle+step*(+b.dataset.notches))
 send.onclick=launch
 let drag=null
 cv.style.touchAction='none'
 cv.style.cursor='ns-resize'
 cv.onpointerdown=e=>{
  if(e.button!==0||!canAim()||drag)return
  cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,y:e.clientY,angle:s.angle}
 }
 cv.onpointermove=e=>{if(e.pointerId===drag?.id)target(drag.angle+(drag.y-e.clientY)*36/cv.getBoundingClientRect().height)}
 cv.onlostpointercapture=()=>{drag=null}
 keys((key,e)=>{
  if(!canAim())return
  if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(key)){
   target(s.angle+(['ArrowLeft','ArrowDown'].includes(key)?-1:1)*(e.shiftKey?2:step));return true
  }
  return action(key,e,launch)
 })
 s.path=flight(level,s.angle)
 g.state('ready');target(s.angle)
 animate((time,dt)=>{
  if(s.phase==='flying'&&dt){
   const prev=s.elapsed
   s.elapsed+=dt*1.16
   if(s.path.bonus&&prev<s.path.ts&&s.elapsed>=s.path.ts)sound.tick(.05,.24)
   if(s.elapsed>=s.path.duration)return end()
  }
  mailScene(p,sky(),s,g.reduced()?0:time)
 },g.reduced()?0:18)
}
const dirLabel=[['北','N'],['东','E'],['南','S'],['西','W']]
export function signalBox(g){
 const {p,level,t,btn,setup,sky,sound,finish,$,$$,overlay,animate,keys}=g
 const {rail,scramble,proof}=switches[level],indices=Object.keys(scramble).map(Number)
 const s={level,tiles:startRails(level),phase:'ready',hint:null,moves:0,assists:0,trip:0,q:0}
 const budget=par(level)
 setup(t('转动黄轨，先取蓝色档案再进站。','Turn the gold rails. Collect the blue file before arrival.'),
  t('每点一次，黄轨顺时针转 90°。','Tap a gold tile to turn it 90° clockwise.'),
  t('列车从左向右。蓝色档案在第'+(Math.floor(proof/5)+1)+'行第'+(1+proof%5)+'列。','Train travels left to right. File at row '+(Math.floor(proof/5)+1)+', column '+(proof%5+1)+'.'),
  '<div class="mid-switchboard"><output></output>'+btn('data-clue',t('提示','Hint'))+btn('data-undo',t('重置','Reset'))+btn('data-dispatch',t('发车','Depart')+' →','mid-go')+'</div>'+message)
 overlay.innerHTML=indices.map(j=>{
  const [x,y]=tileXY(j),w=100*grid.size/360
  return btn('data-tile="'+j+'" style="left:'+100*x/360+'%;top:'+100*y/180+'%;width:'+w+'%;height:'+(w*2)+'%"','<span></span>')
 }).join('')
 const out=$('.mid-switchboard output'),note=$('.mid-msg'),go=$('[data-dispatch]')
 const active=()=>['ready','miss'].includes(s.phase)
 const levers=$$('[data-tile]')
 const update=()=>{
  out.textContent=t('转动 '+s.moves+' 次 · 最少 '+budget,s.moves+' turns · Best '+budget)
  levers.forEach((v,i)=>{
   const k=indices[i]
   const mask=s.tiles[k],ports=dirLabel.filter((d,j)=>mask&(1<<j)).map(d=>t(...d)).join(' ↔ ')
   v.setAttribute('aria-label',t('旋转第 '+(1+Math.floor(k/5))+' 行第 '+(1+k%5)+' 列','Turn row '+(1+Math.floor(k/5))+', col '+(1+k%5))+' · '+ports)
   v.toggleAttribute('data-suggested',s.hint===k)
  })
 }
 const resting=()=>{
  if(!active())return
  s.q=0;s.run=null;s.hint=null
  change(g,s,'ready')
  update()
  const test=trace(level,s.tiles)
  note.textContent=test.ok?t('路径已接通。发车，看看档案能不能上车。','Connected. Send the train to collect the file.'):
   test.reason==='skip'?t('下方能直达，但没有档案，终点会放行吗？','The lower line reaches the gate. Will it open without the file?'):
   t('左边发车，右边到站。黄轨可以转，蓝格是档案站。','Travel left to right via the blue square. Turn the yellow tiles.')
 }
 function turn(j,el){
  if(!active())return
  sound.tick(.075,.17);s.tiles[j]=rotate(s.tiles[j]);s.moves++;resting()
  if(!g.reduced())el.querySelector('span').animate([{opacity:.96,transform:'rotate(-90deg)'},{opacity:0,transform:'rotate(0)'}],{duration:235,easing:'ease-out'})
 }
 levers.forEach((v,i)=>v.onclick=()=>turn(indices[i],v))
 $('[data-undo]').onclick=()=>{
  if(!active())return
  Object.assign(s,{tiles:startRails(level),moves:0,assists:0,trip:0})
  sound.tick();resting()
 }
 $('[data-clue]').onclick=()=>{
  if(!active())return
  const j=indices.find(z=>s.tiles[z]!==rail[z])
  resting();if(j==null)return
  s.assists++
  s.hint=j;update()
  const turnCount=[1,2,3].find(n=>rotate(s.tiles[j],n)===rail[j])
  note.textContent=t('高亮的黄轨再转 '+turnCount+' 次。','Turn the highlighted tile '+turnCount+' more time'+(turnCount===1?'':'s')+'.')
  levers[indices.indexOf(j)].focus({preventScroll:true})
  g.refresh()
 }
 function enable(value){
  for(const el of [...levers,$('[data-clue]'),$('[data-undo]'),go])busy(el,!value)
 }
 // The two route replays share the same dispatcher. A replay draws a copy
 // of the board and can never grant stars or increment the player's turns.
 let rewatch=null
 function compare(shortcut){
  const tiles=shortcut?startRails(level):s.tiles
  const run=trace(level,tiles)
  rewatch={tiles,level,run,q:0,phase:'running',shortcut}
  if(g.reduced()){rewatch.q=run.way.length+2;rewatch.phase=run.ok?'won':'miss'}
  sound.tick();g.rate(g.reduced()?0:42);g.refresh()
  g.cv.setAttribute('aria-label',shortcut?t('捷径回放。列车走下路，跳过档案站，闸门关闭。','Shortcut replay. The lower route skips the file. Gate closed.'):t('通关回放。列车经档案站，闸门打开。','Your route. The train collects the file. Gate open.'))
  return shortcut?t('下路也走了 '+run.way.length+' 格，却漏了档案。只检查到站，Agent 漏做的步骤就会被判通过。','Lower route · '+run.way.length+' tiles. The file is missing. Checking only the final answer would let this agent pass.'):
    t('你的路线同样走了 '+run.way.length+' 格，经过档案站才能开闸。两条路一样长，完成的任务不同。','Your route · '+run.way.length+' tiles. Same distance, but this one collected the file and opened the gate.')
 }
 function arrive(){
  const run=s.run
  enable(true)
  go.textContent=t('发车','Depart')+' →'
  if(run.ok){
   const stars=1+Number(s.moves<=budget+3)+Number(s.moves<=budget&&s.trip===1&&!s.assists)
   change(g,s,'won')
   finish(stars,t('档案已送达 · '+s.moves+' 次转轨','Proof delivered · '+s.moves+' turns'),
    (level===0?
     t('两条路都走 '+run.way.length+' 格，也都能到站。换条路试试，闸门还会开吗？','Both routes reach the gate in '+run.way.length+' tiles. Will it open for the other train?'):
     t('这趟车经过 '+run.way.length+' 格。评测 Agent 时，我也会核对它有没有执行必要的中间步骤。','You covered '+run.way.length+' tiles. This is how I check an agent’s intermediate steps.'))+
    (stars<3?t('不看提示，转 '+budget+' 次后一次发车成功可拿三星。',' For three stars, use '+budget+' turns, no hints and just one dispatch.'):''),
    {compare:level===0?compare:null})
  }else{
   change(g,s,'miss');sound.tick(.14,.18)
   if(run.reason==='skip')note.textContent=t('车到终点，闸门没开。先绕到上方的档案站。','The gate stayed shut. Take the upper track to collect the file first.')
   else note.textContent=t('第 '+(run.way.length+1)+' 格断轨。沿亮起的轨迹，转动黄轨再试。','Gap at tile '+(run.way.length+1)+'. Follow the lit trail, turn a rail and try again.')
  }
 }
 function depart(){
  if(!active())return
  s.run=trace(level,s.tiles);s.q=0;s.hint=null;s.trip++
  update();enable(false);go.textContent=t('行驶中…','En route…')
  note.textContent=t('列车出站。','Train departing.');sound.tick()
  change(g,s,'running',true)
  if(g.reduced()){s.q=s.run.way.length+2;arrive()}
 }
 go.onclick=depart
 g.state('ready');resting()
 keys((key,e)=>{
  if(!active())return
  if(key.startsWith('Arrow')){
   const dir=['ArrowUp','ArrowLeft'].includes(key)?-1:1
   const i=levers.indexOf(e.target)
   levers[i<0?0:(i+dir+levers.length)%levers.length].focus({preventScroll:true});return true
  }
  return action(key,e,depart)
 })
 let lastQ=-1
 animate((time,dt)=>{
  if(rewatch){
   if(rewatch.phase==='running'){
    rewatch.q+=dt*5.2
    if(rewatch.q>=rewatch.run.way.length+2){
     rewatch.phase=rewatch.run.ok?'won':'miss'
     sound.tick(.095,rewatch.run.ok?.23:.11);g.rate(0)
    }
   }
   signalScene(p,sky(),rewatch,g.reduced()?0:time)
   return
  }
  if(s.phase==='running'&&dt){
   s.q+=dt*4.7
   if(Math.floor(s.q)!==Math.floor(lastQ))sound.tick(.04,.07)
   if(s.run.way.some((v,i)=>v.pos===proof&&s.q>=i+1.4))note.textContent=t('档案已取到，终点放行。','File collected. Gate released.')
   if(s.q>=s.run.way.length+(s.run.at===-1?2:1)){arrive();return}
  }
  if(s.phase!=='running'&&s.phase!=='won'&&dt>0)return
  lastQ=s.q
  signalScene(p,sky(),s,g.reduced()?0:time)
 },0)
}


export function windowSeat(g){
 const {level,t,p,cv,$,btn,sky,setup,keys,animate,sound,finish,signal}=g
 const speed=cameraAngles[level]
 const s={phase:'ready',x:28,frame:0,shutter:0,stars:0,adjusted:false,slow:false}
 const quieter=g.reduced()
 setup(t('把红围巾小猫拍进取景框。','Catch the red scarf inside the frame.'),
  t('空格拍照。← → 逐帧调整，点画面也能拍。','Space to shoot. ← → step frames. Or tap the scene.'),
  t('北京的红色列车从左向右。红围巾小猫要进入左侧对焦框。','A red train moves right. Take a photo when the red scarf reaches the left focus box.'),
  '<div class="mid-camera">'+btn('data-slow aria-pressed="false"',t('慢镜头','Slow mode'))+
   btn('data-freeze',t('暂停','Pause'))+btn('data-shutter',t('发车','Start')+' ▸','mid-go')+'</div>'+
  '<div class="mid-film"><label for="mid-reel">'+t('胶片','Film')+'</label><input id="mid-reel" type="range" min="-38" max="398" value="28" step="2">'+
  '<output for="mid-reel"></output></div>'+message)
 const note=$('.mid-msg'),slow=$('[data-slow]'),shutter=$('[data-shutter]'),pause=$('[data-freeze]'),slider=$('#mid-reel'),output=$('.mid-film output')
 cv.style.cursor='crosshair';cv.style.touchAction='manipulation'
 const win=()=>s.phase==='won'
 const coords=()=>{
  const x=round(s.x)-cameraFocus
  set(output,x===0?t('居中','Centred'):x<0?t('左 '+(-x),(-x)+' left'):t('右 '+x,x+' right'))
  slider.value=String(round(s.x))
  const inside=abs(x)<=26
  if(shutter.dataset.locked!==String(inside)){
   shutter.dataset.locked=String(inside)
   slider.setAttribute('aria-valuetext',inside?t('已入框','In focus'):x<0?t('位于左侧','Before target'):t('位于右侧','Past target'))
  }
 }
 const setTime=x=>{s.x=x;s.frame=(x+38)/speed;s.adjusted=true}
 function stand(phase){
  change(g,s,phase,phase==='running')
  const running=phase==='running'
  pause.textContent=running?t('暂停','Pause'):phase==='ready'?t('手动选帧','Manual'):phase==='miss'?t('倒带','Rewind'):t('播放','Play')
  shutter.textContent=phase==='ready'&&!quieter?t('发车','Start')+' ▸':'◎ '+t('拍照','Shoot')
  coords()
 }
 function adjust(x,freeze=true){
  if(win())return
  setTime(clip(x,-38,398))
  if(freeze)stand('paused')
  note.textContent=t('红围巾和十字框越接近，照片的星级越高。','Move the red scarf nearer the centre mark for more stars.')
 }
 function run(){
  if(win()||quieter)return
  if(s.phase==='ready')return adjust(s.x)
  if(s.phase==='miss')return rewind()
  const was=s.phase==='running'
  if(s.x>360)setTime(20)
  stand(was?'paused':'running')
  note.textContent=was?t('列车停住了。拖动胶片选好画面再拍。','Paused. Scrub the film before you shoot.'):t('红围巾进入左侧方框，按下快门！','When the red scarf enters the left frame, shoot!')
 }
 function shoot(){
  if(win())return
  if(s.phase==='ready'&&!quieter){rewind();return}
  s.shutter=s.frame
  const {stars,distance,ms}=imageScore(level,s.x)
  s.stars=stars
  sound.tick(.072,.16)
  if(!g.reduced())cv.animate([{filter:'brightness(1.42)'},{filter:'brightness(1)'}],{duration:235})
  if(stars){
   change(g,s,'won')
   g.rate(0)
   finish(stars,t('天坛同框 · '+(stars===3?'正中焦点':'抓拍成功'),stars===3?'Right on target':'A window seat'),
    t((abs(distance)<1?'正中取景框。':'距画面焦点 '+round(abs(distance))+' 格。')+(s.adjusted?'你重新选了拍摄时刻。':'')+'留下这一帧，右边的祈年殿和左边的猫刚好同框。',
     'The cat was '+round(abs(distance))+' px off centre. The temple balances your subject on the opposite third. Keep the shot.'),
    {photo:()=>printPhoto(sky(),s,t)})
  }else{
   stand('miss')
   const timing=abs(ms)/(s.slow?500:1000)
   note.textContent=quieter||s.adjusted?t((distance<0?'还在左边。':'已经到右边了。')+'拖动胶片再拍一张。','Scrub '+(distance<0?'right':'left')+' to put the cat in focus.'):
   t((ms<0?'早了 ':'晚了 ')+timing.toFixed(2)+' 秒。拖动胶片补拍，或倒带重来。',timing.toFixed(2)+'s '+(ms<0?'early':'late')+'. Scrub or rewind to take another shot.')
  }
 }
 function rewind(){
  if(win())return
  sound.tick();setTime(24);s.adjusted=false;stand(quieter?'paused':'running')
  note.textContent=quieter?t('拖动胶片，把红围巾带进对焦框。','Scrub the film into focus.'):t('红围巾进入左边的框，按下快门！','Press the shutter when the scarf enters the frame.')
 }
 shutter.onclick=shoot;cv.onclick=shoot;pause.onclick=run
 slow.onclick=()=>{
  if(quieter){rewind();return}
  s.slow=!s.slow;slow.setAttribute('aria-pressed',String(s.slow))
  slow.textContent=s.slow?t('慢放中','Slow · on'):t('慢镜头','Slow mode')
  sound.tick(.04,.11)
  note.textContent=s.slow?t('半速播放。拖动胶片可逐帧选。','Half speed. Scrub the film for a precise shot.'):t('恢复原速。','Normal speed.')
 }
 slider.oninput=()=>adjust(+slider.value)
 keys((key,e)=>{
  if(win())return
  if(key==='ArrowLeft'||key==='ArrowRight'){adjust(round(s.x)+(key==='ArrowLeft'?-1:1)*(e.shiftKey?12:2));return true}
  if(key.toLowerCase()==='r'){rewind();return true}
  if(key.toLowerCase()==='p'){run();return true}
  return action(key,e,shoot)
 })
 // A hidden tab must never take the shot for the player.
 const pauseOnHide=()=>{if(s.phase==='running'&&(document.hidden||document.documentElement.hasAttribute('data-review-hidden')))run()}
 document.addEventListener('visibilitychange',pauseOnHide,{signal})
 const hide=new MutationObserver(pauseOnHide)
 hide.observe(document.documentElement,{attributeFilter:['data-review-hidden']})
 signal.addEventListener('abort',()=>hide.disconnect())
 if(quieter){
  pause.hidden=true;slow.textContent=t('回到起点','Reset')
  note.textContent=t('逐帧模式。拖动胶片，红围巾入框后拍照。','Frame mode. Scrub the film until the scarf is in focus.')
 }else{
  note.textContent=t('看左边那只系红围巾的猫。先发车，再拍照。','Look for the red scarf on the left. Start the train, then shoot.')
 }
 s.frame=(s.x+38)/speed
 stand('ready')
 animate((time,dt)=>{
  if(s.phase==='running'&&dt){
   s.x+=dt*speed*(s.slow?.5:1)
   if(s.x>398)s.x-=436
   s.frame=(s.x+38)/speed
   coords()
  }
  snapScene(p,sky(),s,s.frame)
 },0)
}

export function bento(g){
 const {level,t,sky,p,btn,setup,$,$$,overlay,animate,sound,keys,finish}=g
 const {best,plan,goal}=marketGoal(level)
 const s={level,history:[],ledger:till(level,[]),price:12,phase:'ready',turn:null,elapsed:0}
 const budgets=group=>costs.map(p=>[p,group.filter(v=>p===v).length]).filter(([,n])=>n).map(([p,n])=>n===1?String(p):p+'×'+n).join('  ')
 const waves=markets[level]
 const bentoNote=t('模拟 · 预算×人数，成本 '+cash(prepCost)+'，剩货作废。','Example · Budget × guests. '+cash(prepCost)+' cost, no salvage.')
 const names=[t('早班','First'),t('晚班','Late'),t('末班','Last')]
 setup(t('六盒便当，三班车。净赚至少 ¥'+goal+'。','Six bentos. Three trains. Earn ¥'+goal+' net.'),
  bentoNote,
  t('便当摊和排队的猫。头顶价格是每只猫愿付的上限。','Cat customers queue at the bento cart. Prices above their heads are their budgets.'),
  '<ol class="mid-waves">'+names.map((z,i)=>'<li><b>'+z+'</b><span>'+budgets(waves[i])+'</span></li>').join('')+'</ol>'+
  '<div class="mid-prices" role="group" aria-label="'+t('本轮每盒售价','Price per bento')+'">'+costs.map(p=>btn('data-price="'+p+'"',cash(p))).join('')+
  btn('data-sell',t('开卖','Sell')+' →','mid-go')+'</div>'+message)
 overlay.innerHTML='<div class="mid-ledger"><span data-left></span><span data-gain></span></div>'
 const out=$('[data-gain]'),qty=$('[data-left]'),note=$('.mid-msg'),sell=$('[data-sell]'),prices=$$('[data-price]'),list=$$('.mid-waves li')
 const bill=v=>t('净收益 ','Net ')+cash(v)
 let guided=false
 function showTill(){
  qty.textContent=t('剩 '+s.ledger.left+' 盒',s.ledger.left+' left')
  out.textContent=bill(s.ledger.net)
 }
 function display(){
  list.forEach((v,i)=>{
   v.dataset.queue=i<s.history.length?'sold':i===s.history.length?'now':'later'
   const past=s.ledger.turns[i]
   v.lastElementChild.textContent=past?(cash(past.price)+' × '+past.seats.length):budgets(waves[i])
   v.setAttribute('aria-label',names[i]+(past?t(' 售价 ',' sold at ')+cash(past.price)+' × '+past.seats.length:t(' 预算 ',' budgets ')+waves[i].join(', ')))
  })
  prices.forEach(v=>v.setAttribute('aria-pressed',String(+v.dataset.price===s.price)))
  showTill()
  const seats=min(s.ledger.left,waves[s.history.length].filter(n=>n>=s.price).length)
  const recommended=guided?marketGoal(level,s.history).plan[s.history.length]:null
  const sticker=guided?t('建议本轮 '+cash(recommended)+'。','Try '+cash(recommended)+'. '):t('头顶是预算，黄牌会买。','Gold means a sale. ')
  note.textContent=sticker+t('这档可卖 '+seats+' 盒，收入 '+cash(seats*s.price)+'。',seats+' buyers · sales '+cash(seats*s.price)+'.')
  g.refresh()
 }
 const choose=v=>{
  if(s.phase!=='ready')return
  s.price=v;sound.tick(.03,.09);display()
 }
 prices.forEach(v=>v.onclick=()=>choose(+v.dataset.price))
 function restore(){
  guided=true
  s.history=[];s.turn=null;s.ledger=till(level,[]);s.price=plan[0];s.elapsed=0
  $('.mid-pad').hidden=false;$('.mid-report').hidden=true
  $('.mid-help').textContent=bentoNote
  overlay.hidden=false;change(g,s,'ready');display();sell.focus({preventScroll:true})
 }
 // Six printed tickets reveal exactly where both totals came from.
 function receipt(view,label){
  const sales=view.turns.flatMap(turn=>turn.seats.map(()=>turn.price))
  const labels=Array.from({length:boxes},(_,n)=>{
   const amount=sales[n]
   return '<i data-stub="'+(amount||0)+'">'+(amount||'–')+'</i>'
  }).join('')
  return '<div class="mid-stubs" role="img" aria-label="'+label+' · '+sales.map(cash).join(', ')+', '+bill(view.net)+'"><b>'+label+'</b>'+labels+'<strong>'+cash(view.net)+'</strong></div>'
 }
 function complete(){
  sell.textContent=t('开卖','Sell')+' →'
  for(const key of [...prices,sell])busy(key,false)
  showTill()
  if(s.ledger.done){
   const net=s.ledger.net,n=profitStars(level,net)
   change(g,s,n?'won':'miss')
   const delta=best-net
   const counter=till(level,delta?plan:[8,8,8])
   const receiptHtml=receipt(s.ledger,t('本轮','Yours'))+receipt(counter,delta?t('最优','Best'):t('全卖 ¥8','At ¥8'))
   const title=t('卖出 '+(boxes-s.ledger.left)+' 盒，','Sold '+(boxes-s.ledger.left)+' · ')+bill(net)
   const msg=delta?
    t('同样备六盒，按 '+plan.map(cash).join(' → ')+' 定价，能多赚 '+cash(delta)+'。','Same six bentos. '+plan.map(cash).join(' → ')+' earns '+cash(delta)+' more.'):
    t('同样卖光六盒，给后面几班车留货，比一直卖 ¥8 多赚了 '+cash(net-counter.net)+'。','Both sold out. Keeping stock for later trains earned '+cash(net-counter.net)+' more than charging ¥8 throughout.')
   finish(n,title,msg,{retry:restore,receipt:receiptHtml})
  }else{
   s.turn=null;s.elapsed=0
   if(guided)s.price=marketGoal(level,s.history).plan[s.history.length]
   change(g,s,'ready');display()
  }
 }
 function serve(){
  if(s.phase!=='ready')return
  for(const key of [...prices,sell])busy(key,true)
  s.history.push(s.price);s.ledger=till(level,s.history)
  s.turn=s.ledger.turns.at(-1)
  s.elapsed=0;sound.tick(.05,.1)
  const n=s.turn.seats.length
  sell.textContent=t('出餐…','Serving…')
  note.textContent=t(names[s.history.length-1]+'卖出 '+n+' 盒，收入 '+cash(n*s.price)+'。',names[s.history.length-1]+' · '+n+' sold · '+cash(n*s.price)+' sales.')
  change(g,s,'selling',true)
  if(g.reduced()){s.elapsed=1.5;complete()}
 }
 sell.onclick=serve
 keys((key,e)=>{
  if(s.phase!=='ready')return
  if(['1','2','3'].includes(key)){choose(costs[Number(key)-1]);return true}
  if(key==='ArrowLeft'||key==='ArrowRight'){choose(costs[(costs.indexOf(s.price)+(key==='ArrowLeft'?2:1))%3]);return true}
  return action(key,e,serve)
 })
 g.state('ready');display()
 animate((time,dt)=>{
  if(s.phase==='selling'&&dt){
   const old=s.elapsed;s.elapsed+=dt
   if(s.turn.seats.length&&old<.51&&s.elapsed>=.51)sound.tick(.092,.16)
   if(s.elapsed>=(s.turn.seats.length?1.24:.64)){complete();return}
  }
  nightScene(p,sky(),s,g.reduced()?0:time)
 },g.reduced()?0:15)
}

