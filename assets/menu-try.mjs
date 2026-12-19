import {isolated} from '../studio/menu/split.mjs?v=1220';
import {dishes} from '../studio/menu/search.mjs?v=1220';
import {relay} from './preview-entry.mjs?v=1220';

const read=(popular)=>{
 const result=isolated({expand:true,popular});
 const row=result.rows.find(r=>r.q==='shawerma chicken wrap');
 const dish=dishes.find(d=>d.id===row.after[0]);
 return {result,row,dish};
};
export const menuTrial=(popular=true)=>{
 const {result,row,dish}=read(popular);
 return {hit:result.found,top:result.first,total:result.rows.length,zh:dish.zh,en:dish.en,query:row.q,rank:row.after.indexOf(row.id)+1};
};
export function initMenu(panel,{words,feedback}){
 const buttons=[...panel.querySelectorAll('[data-menu-try]')],summary=panel.querySelector('[data-menu-summary]');
 for(const button of buttons){
  button.disabled=false;
  button.addEventListener('click',()=>{
   const popular=button.dataset.menuTry==='popular',m=menuTrial(popular);
   buttons.forEach(item=>item.setAttribute('aria-pressed',item===button?'true':'false'));
   words(panel.querySelector('[data-trial-first]'),m.zh,m.en);
   panel.querySelector('[data-menu-top]').textContent=m.top+' / '+m.total;
   panel.querySelector('[data-menu-found]').textContent=m.hit+' / '+m.total;
   panel.querySelector('[data-menu-metrics]').dataset.match=String(m.rank===1);
   words(summary,
    popular?'鸡肉卷排到第 '+m.rank+' 位。销量优先让 '+(m.total-m.top)+' 条查询的首位偏离了原意。':'鸡肉卷回到首位。没有减少候选，只把菜名匹配放在销量之前。换一批问法，结果还成立吗？',
    popular?'Chicken drops to #'+m.rank+'. Popularity puts the wrong dish first for '+(m.total-m.top)+' queries.':'Chicken returns to #1. Same candidates, but intent outranks sales. Does this hold on a new batch?');
   feedback(panel.querySelector('[data-menu-metrics]'));relay(panel,popular);
  });
 }
}
