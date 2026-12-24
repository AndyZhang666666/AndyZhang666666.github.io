// The exhibit and the stand-alone feed share the fixture and scoring trace.
// Loading this module never imports the application's UI or stores a choice.
import {sample} from '../next-screen/scenes.mjs';
import {createSession, rank} from '../next-screen/rank.mjs';

export const number = id => String(id).padStart(2, '0');
export const photograph = id => '/next-screen/art/'+number(id)+'.webp';

export function nextTrial(state) {
 const view=rank(sample.items,sample.event,state);
 const {top,byId,topic,diff,original}=view;
 const frames=top.map(id=>({...byId[id],subject:sample.topics[byId[id].topic]}));
 const remaining=frames.filter(item=>item.topic===topic).map(item=>number(item.id));
 const count=view.state.choice==='original'
  ?diff.topicCount+' / '+top.length
  :original.topicCount+' → '+diff.topicCount;
 const messages={
  original:['你平时偶尔看露营。这次完播该算进去吗？','You watch camping clips occasionally. Should this view count too?'],
  excludeWatch:[
   '已忽略这次完播。'+remaining.join('、')+' 靠原有兴趣留下了。',
   'This view no longer counts. Earlier interest keeps '+remaining.join(', ')+' in the feed.'
  ],
  pauseTopic:['今天先不推露营。明天会恢复。','No more camping today. It returns tomorrow.']
 };
 return {frames,count,topic:sample.topics[topic],message:messages[view.state.choice]};
}

export function initNextScreen(panel,{words,reduced,relay,syncNextLinks}) {
 const session=createSession();
 const list=panel.querySelector('[data-next-grid]');
 const undo=panel.querySelector('[data-next-undo]');
 const actions=[...panel.querySelectorAll('[data-next-choice]')];
 const tiles=new Map([...list.children].map(tile=>[Number(tile.dataset.nextId),tile]));
 function paint(){
  const {frames,count,message}=nextTrial(session.state);
  const before=new Map([...list.children].map(tile=>[tile,tile.getBoundingClientRect()]));
  const ordered=frames.map(item=>{
   if(!tiles.has(item.id)){
    const tile=list.firstElementChild.cloneNode(true);
    tile.dataset.nextId=item.id;
    tile.querySelector('img').src=photograph(item.id);
    tile.querySelector('b').textContent=number(item.id);
    tiles.set(item.id,tile);
   }
   const tile=tiles.get(item.id);
   tile.getAnimations().forEach(animation=>animation.cancel());
   words(tile.querySelector('small'),...item.subject);
   words(tile.querySelector('.showcase-sr'),...item.title);
   return tile;
  });
  list.replaceChildren(...ordered);
  panel.querySelector('[data-next-count]').textContent=count;
  words(panel.querySelector('[data-next-status]'),...message);
  const choice=session.state.choice==='original'?null:session.state.choice;
  for(const button of actions)button.setAttribute('aria-pressed',String(button.dataset.nextChoice===choice));
  panel.querySelector('[data-next-original]').hidden=!choice;
  undo.disabled=!session.canUndo;
  relay(panel,choice);
  syncNextLinks();
  if(reduced())return;
  for(const tile of ordered){
   const from=before.get(tile),to=tile.getBoundingClientRect();
   const start=from?{transform:`translate(${from.x-to.x}px,${from.y-to.y}px)`}:{opacity:0};
   tile.animate([start,{transform:'none',opacity:1}],{duration:230,easing:'cubic-bezier(.2,.78,.2,1)'});
  }
 }
 for(const button of actions){
  button.disabled=false;
  button.addEventListener('click',()=>{if(session.applyChoice(button.dataset.nextChoice))paint();});
 }
 undo.addEventListener('click',()=>{
  const last=actions.find(button=>button.dataset.nextChoice===session.state.choice);
  if(session.undo())paint();
  if(undo.disabled)last?.focus({preventScroll:true});
 });
}
