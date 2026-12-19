import {dishes,originalQueries,searchFactors} from './search.mjs?v=1220';

// Fixed follow-up set, not part of the menu alias editor or the original 18.
// Intent labels are illustrative. We keep ambiguous modifiers visible.
export const holdout=[
 ['beef wrap','bw'],['chicken wrap','cw'],['falafel in a wrap','fw'],
 ['wrap with beef','bw'],['chicken shawerma wrap','cw'],
 ['شاورما لحم ساندويتش','bw'],['شاورما دجاج صحن','cp'],['iced mint tea','mt']
].map(([q,id])=>({q,id}));
export const poolFor=extra=>extra?holdout:originalQueries;
export function isolated({expand=false,popular=false,extra=false}={}){
 const rows=poolFor(extra).map(({q,id})=>{
   const rank=options=>searchFactors(dishes,q,options).map(r=>r.dish.id);
   const before=rank({}),after=rank({expand,popular});
   const delta=Number(after[0]===id)-Number(before[0]===id);
   return {q,id,before,after,delta,found:after.includes(id),first:after[0]===id};
 });
 const count=predicate=>rows.filter(predicate).length;
 return {rows,found:count(r=>r.found),first:count(r=>r.first),gained:count(r=>r.delta>0),lost:count(r=>r.delta<0)};
}
export function readSplit(p){
 const flag=(key,fallback)=>p.getAll(key).length===1&&['1','0'].includes(p.get(key))?p.get(key)==='1':fallback;
 return {expand:flag('expand',true),popular:flag('popular',true),extra:flag('extra',false)};
}
