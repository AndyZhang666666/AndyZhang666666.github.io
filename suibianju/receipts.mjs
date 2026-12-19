// Separate, invitation-only paper trail. Never reads any participant, personal
// preference, draft or vote in the four-person exercise.
import {createSession, TTL} from './engine.mjs?v=20261024-v2';
export const tables=createSession(0).candidates.filter(r=>['r1','r2'].includes(r.id));
const oneOf=(v,set)=>set.includes(v);
const seats=['A','B'];
const answers=['yes','no','withdraw'];
const validId=id=>typeof id==='string'&&/^[a-f0-9]{24}$/.test(id);
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const validOffer=(v,now)=>v&&validId(v.id)&&integer(v.time,1,now+60000)&&v.time+TTL>now&&
  tables.some(t=>t.id===v.dish)&&integer(v.ceiling,1,10000)&&integer(v.version,1,99999);
function fail(code){throw new Error(code);}
export function issue(dish,price,previous=null,time=Date.now(),id){
 if(!id)id=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
 if(!/^[1-9]\d{0,4}$/.test(String(price)))fail('price');
 const offer={id,time,dish,ceiling:Number(price),version:(previous?.version||0)+1};
 if(!validOffer(offer,time))fail('price');
 return {...offer,votes:{}};
}
export function invitation(offer,seat,now=Date.now()){
 if(!validOffer(offer,now)||!seats.includes(seat))fail('expired');
 return ['SB1',offer.id,offer.time,offer.version,offer.dish,offer.ceiling,seat].join('.');
}
export function parseInvitation(raw,now=Date.now()){
 const [tag,id,time,version,dish,ceiling,seat]=String(raw).split('.');
 const offer={id,time:Number(time),dish,ceiling:Number(ceiling),version:Number(version)};
 if(tag!=='SB1'||invitation(offer,seat,now)!==raw)fail('invalid');
 return {offer,seat};
}
export function respond(raw,choice,now=Date.now()){
 parseInvitation(raw,now);
 if(!answers.includes(choice))fail('invalid');
 return [raw,choice,now].join('.');
}
export function inspectReceipt(table,raw,now=Date.now()){
 if(typeof raw!=='string'||raw.length>160)fail('invalid');
 const parts=raw.trim().split('.');
 if(parts.length!==9)fail('invalid');
 const [choice,time]=parts.splice(7);
 const sent=Number(time),{offer,seat}=parseInvitation(parts.join('.'),now);
 if(invitation(table,seat,now)!==invitation(offer,seat,now))fail('stale');
 if(!oneOf(choice,answers)||!integer(sent,offer.time-60000,now+60000)||String(sent)!==time)fail('invalid');
 if(table.votes[seat]?.sent>=sent)fail('older');
 return {seat,choice,sent};
}
export function receive(table,raw,now=Date.now()){
 const vote=inspectReceipt(table,raw,now);
 return {...table,votes:{...table.votes,[vote.seat]:vote}};
}
export function agreed(table,now=Date.now()){
 return !!validOffer(table,now)&&seats.every(s=>table.votes[s]?.choice==='yes');
}
export function restoreTable(raw,now=Date.now()){
 const t=JSON.parse(raw);
 if(!validOffer(t,now)||!t.votes||typeof t.votes!=='object')fail('expired');
 const {id,time,version,dish,ceiling}=t;
 let out={id,time,version,dish,ceiling,votes:{}};
 for(const [s,v] of Object.entries(t.votes)){
  if(s!==v.seat)fail('invalid');
  out=receive(out,invitation(out,s,now)+'.'+v.choice+'.'+v.sent,now);
 }
 return out;
}
