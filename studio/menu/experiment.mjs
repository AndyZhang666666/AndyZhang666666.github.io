import {dishes} from './search.mjs?v=1220';
import {isolated,readSplit} from './split.mjs?v=1220';
import {t,escapeText as esc} from '../ui.mjs';

const state=readSplit(new URLSearchParams(location.search));
let decision='', focused='', touched=false;
const source=()=>state.extra?'holdout':'reference';
export function experimentReport(){
 return {source:source(),baseline:'alias',...state,...isolated(state),decision:decision||null};
}
export function copyFlags(url){
 if(!touched&&!['expand','popular','extra'].some(k=>new URLSearchParams(location.search).has(k)))return;
 for(const [k,v] of Object.entries(state))url.searchParams.set(k,v?'1':'0');
}
function dish(id){
 const row=dishes.find(d=>d.id===id);
 return row?t(row.zh,row.en):t('无匹配','No match');
}
export function experiment(root,share){
 root.innerHTML=`<header><h2>${t('把两条规则拆开试','Which change costs first place?')}</h2>
 <button id="menu-pool" aria-pressed="${state.extra}"></button></header>
 <p>${t('先补拼写别名，固定菜单与标注。再分别改变谁能入选、谁排在前面。','Keep spelling aliases fixed. Change eligibility and ranking independently.')}</p>
 <div class="split-body"><div>
  <div class="split-switches">${['expand','popular'].map((k,i)=>`<label><input type="checkbox" id="menu-${k}" ${state[k]?'checked':''}><span>${i?t('热销卷优先','Popular wraps first'):t('扩大到同类卷','Include other wraps')}</span></label>`).join('')}</div>
  <div id="split-output" aria-live="polite" aria-atomic="true"></div>
 </div><div class="split-evidence"><div id="split-list"></div><div id="split-case" aria-live="polite"></div></div></div>
 <div class="split-vote"><b>${t('下一步做什么？','What next?')}</b>
 <button data-choice="pilot">${t('小范围验证当前规则','Pilot these rules')}</button>
 <button data-choice="label">${t('暂缓，补充标注','Collect more labels')}</button></div>
 <div id="split-note" role="status"></div>`;
 const get=id=>root.querySelector('#'+id);
 function showExample(rows){
   const row=rows.find(r=>r.q===focused)||rows.find(r=>r.delta<0)||rows.find(r=>!r.first)||rows[0];
   focused=row.q;
   get('split-list').querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.item===focused)));
   const position=row.after.indexOf(row.id)+1;
   const why=position>1?t('找到了，但被排在后面','Found, but ranked lower'):position===1?t('命中目标','On target'):t('目标没进候选','Target missing');
   get('split-case').innerHTML=`<bdi>${esc(row.q)}</bdi><p>${t('目标','Target')} · ${dish(row.id)}　${why}</p><div>${t('首位','First')}　${dish(row.before[0])} → <b>${dish(row.after[0])}</b></div>
     ${position>1?`<small>${t('候选顺序','Ranking')}　${row.after.map(dish).join(' / ')}</small>`:''}`;
 }
 function render(){
   const result=isolated(state),baseline=isolated({extra:state.extra});
   const {rows,first,found,lost,gained}=result;
   const rejected=rows.filter(r=>!r.first),pool=rejected.length?rejected:rows.slice(0,1);
   get('menu-pool').textContent=state.extra?t('换回原始 18 条','Back to original 18'):t('换 8 条新查询验证 →','Test 8 held-out queries →');
   get('menu-pool').setAttribute('aria-pressed',String(state.extra));
   const note=state.extra?t('留出 8 条 · 未参与别名配置','8 held out · no alias tuning'):t('原始 18 条 · 固定样例','18 original labels');
   get('split-output').innerHTML=`<small>${note}</small>
     <div class="split-metrics"><span>${t('找到目标','Found')}<b>${baseline.found} → ${found}</b></span><span>${t('首位正确','Correct #1')}<b data-dropped="${first<baseline.first}">${baseline.first} → ${first}</b></span></div>
     <p>${t('与只补别名相比，首位改善 '+gained+' 条，变差 '+lost+' 条。','Compared with aliases alone, '+gained+' gain and '+lost+' lose first place.')}</p>`;
   get('split-list').innerHTML=`<small>${rejected.length?t('逐条看没排第一的查询','Inspect every miss'):t('本组都排第一，抽查一条','All first. Check a query.')}</small><div>${pool.map((row,i)=>`<button data-item="${esc(row.q)}" aria-label="${esc(row.q)}">${String(i+1).padStart(2,'0')}</button>`).join('')}</div>`;
   get('split-list').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{focused=btn.dataset.item;showExample(pool);});
   showExample(pool);
   root.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.choice===decision)));
   const reason=decision==='label'?t('优先标记模糊修饰词与空结果，冻结规则后换下一批查询。','Label modifiers and null results before testing on fresh examples.')
     :lost?t('先核对失去首位的 '+lost+' 条，给精确匹配设保护条件。','Review the '+lost+' losses and protect exact matches first.')
     :t('跟踪首位正确率和点错后的退款。小样本不足以决定全量。','Track correct first results and refunds. These few examples cannot justify rollout.');
   get('split-note').innerHTML=decision?`<p>${reason} ${t('选择随下方对照一起导出。','Included in the comparison export.')}</p>
     <a href="/bundle-lab/simulate/?v=1&amp;sample=cola-rice&amp;adoption=0.25&amp;discount=0.12">${t('菜找对了，多卖一杯可乐就多赚吗？','If the diner adds a cola, does the store earn more?')} ↗</a>`:'';
 }
 function change(patch){
   Object.assign(state,patch);touched=true;decision='';focused='';share();render();
 }
 get('menu-pool').onclick=()=>change({extra:!state.extra});
 for(const key of ['expand','popular'])get('menu-'+key).onchange=e=>change({[key]:e.target.checked});
 root.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{decision=b.dataset.choice;render();});
 render();
}
