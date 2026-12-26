import {sample} from './scenes.mjs';
import {trialFeed, control, initial} from './policy-model.mjs';

export const presets=[
  {choice:'excludeWatch',scenario:'weekend',day:'today',title:['替朋友查装备','Helping a friend']},
  {choice:'pauseTopic',scenario:'weekend',day:'today',title:['露营刚回来','Back from a trip']},
  {choice:'original',scenario:'regular',day:'today',title:['每周都去露营','Weekly camping']},
  {choice:'muteAuthor',scenario:'weekend',day:'today',title:['想换个作者','Different creator']}
];

export function inspect(order,marks) {
  const selected=sample.items.map(i=>i.id);
  return {
    hits:order.filter(id=>marks[id]===1),
    misses:selected.filter(id=>marks[id]===1&&!order.includes(id)),
    unwanted:order.filter(id=>marks[id]===-1)
  };
}

export function experiment(state,marks,events=[],policy=null) {
  // Hold everything except the feedback constant in the first round.
  // For a policy trial, hold the feedback and event history constant too.
  const original=policy?state:{...state,choice:'original'};
  const a=trialFeed(original,control,events);
  const b=trialFeed(state,policy||control,events);
  const left=inspect(a,marks),right=inspect(b,marks);
  const removed=a.filter(id=>!b.includes(id));
  return {a,b,left,right,same:a.every((id,i)=>b[i]===id),
    recovered:right.hits.filter(id=>!a.includes(id)),
    collateral:removed.filter(id=>marks[id]===1),
    avoided:removed.filter(id=>marks[id]===-1),
    introduced:right.unwanted.filter(id=>!a.includes(id))};
}
export function startingTrial(state) {
  return {state:{...state},policy:state.choice==='original'?{...initial}:null,events:[]};
}
