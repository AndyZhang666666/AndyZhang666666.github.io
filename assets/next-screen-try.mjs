// The exhibit and the stand-alone feed share the fixture and scoring trace.
// Loading this module never imports the application's UI or stores a choice.
import {sample} from '../next-screen/scenes.mjs';
import {createSession, rank, compareHistories} from '../next-screen/rank.mjs?v=2';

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
 const histories=compareHistories(view.state);
 const alternate=histories.find(row=>row.key!==view.state.scenario);
 const regular=view.state.scenario==='regular';
 const photos=diff.removed.filter(id=>byId[id].filter==='muteAuthor'&&byId[id].topic==='photo').map(number);
 const messages={
  original:['完播会给同类加分。替朋友做功课，也该算进你的兴趣吗？','A complete watch boosts similar posts. Should research for a friend count?'],
  excludeWatch:[
   '去掉这次加分，'+remaining.join('、')+' 仍在。'+(regular?'偶尔看':'经常看')+'的人会留下 '+alternate.after+' 条。',
   'Earlier interest keeps '+remaining.join(', ')+'. A'+(regular?'n occasional':' frequent')+' viewer keeps '+alternate.after+'.'
  ],
  pauseTopic:view.state.day==='today'?['今天不推露营。明天恢复，原来的兴趣还在。','Camping returns tomorrow. Past interest stays intact.']:['暂停到期，露营又回来了。','Camping is back after the pause.'],
  muteAuthor:photos.length?['同一作者的 '+photos.join('、')+' 摄影也消失了。那次观看仍然算数。','Photo '+photos.join(', ')+' is gone too. The watch still counts.']:['已隐藏这位作者，观看仍然算数。','Creator hidden. The watch still counts.']
 };
 return {frames,count,histories,topic:sample.topics[topic],message:messages[view.state.choice]};
}

export function initNextScreen(panel,{words,reduced,relay,syncNextLinks}) {
 const session=createSession();
 const list=panel.querySelector('[data-next-grid]');
 const undo=panel.querySelector('[data-next-undo]');
 const actions=[...panel.querySelectorAll('[data-next-choice]')];
 const histories=[...panel.querySelectorAll('[data-next-scene]')];
 const tiles=new Map([...list.children].map(tile=>[Number(tile.dataset.nextId),tile]));
 function paint(){
  const {frames,count,message,histories:rows}=nextTrial(session.state);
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
   tile.dataset.camping=String(item.topic===sample.event.topic);
   return tile;
  });
  list.replaceChildren(...ordered);
  panel.querySelector('[data-next-count]').textContent=count;
  words(panel.querySelector('[data-next-status]'),...message);
  const choice=session.state.choice==='original'?null:session.state.choice;
  for(const button of actions)button.setAttribute('aria-pressed',String(button.dataset.nextChoice===choice));
  for (const button of histories) {
   const row=rows.find(item=>item.key===button.dataset.nextScene);
   button.setAttribute('aria-pressed',String(row.key===session.state.scenario));
   button.querySelector('b').textContent=choice?row.before+' → '+row.after:row.before+' / '+row.positions.length;
  }
  const active=choice||session.state.scenario!=='weekend';
  panel.querySelector('[data-next-original]').hidden=!active;
  undo.disabled=!session.canUndo;
  relay(panel,active?session.state:null);
  const policy=panel.querySelector('[data-next-policy]');
  if (policy) {
   const link=new URL(panel.querySelector('[data-selected-demo]').href);
   policy.href=link.pathname+link.search+'#policy';
  }
  syncNextLinks();
  if(reduced())return;
  for(const tile of ordered){
   const from=before.get(tile),to=tile.getBoundingClientRect();
   const start=from?{transform:`translate(${from.x-to.x}px,${from.y-to.y}px)`}:{opacity:0};
   tile.animate([start,{transform:'none',opacity:1}],{duration:230,easing:'cubic-bezier(.2,.78,.2,1)'});
  }
 }
 for(const button of histories){
  button.disabled=false;
  button.addEventListener('click',()=>{if(session.update({scenario:button.dataset.nextScene}))paint();});
 }
 for(const button of actions){
  button.disabled=false;
  button.addEventListener('click',()=>{if(session.applyChoice(button.dataset.nextChoice))paint();});
 }
 undo.addEventListener('click',()=>{
  const last=actions.find(button=>button.dataset.nextChoice===session.state.choice)||histories.find(button=>button.dataset.nextScene===session.state.scenario);
  if(session.undo())paint();
  if(undo.disabled)last?.focus({preventScroll:true});
 });
}
