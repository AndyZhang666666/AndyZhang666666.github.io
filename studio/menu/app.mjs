import {withMenuEdits,withQueryEdits,search,compare,parseMenu,rules,originalQueries,modes} from './search.mjs?v=1220';
import {experiment,experimentReport,copyFlags} from './experiment.mjs?v=1220';
import {t,escapeText as esc,startPage,download} from '../ui.mjs';

const $ = id => document.getElementById(id);
const labels = () => ({literal:t('按原词','Literal'),alias:t('补别名','Aliases'),wide:t('放宽卷类，热销优先','All wraps by popularity')});
const reasons = key => ({name:t('名称吻合','Name match'),terms:t('词项吻合','Term match'),category:t('同为卷类','Also a wrap')})[key];
const menu = () => withMenuEdits(custom);
const judgments = () => withQueryEdits(custom);
const pairs = [['literal','alias'],['alias','wide'],['literal','wide']];
const sampleId = i => i ? 'm'+(i+1) : 'wrap';
const initial = new URLSearchParams(location.search);
const id = originalQueries.findIndex((_,i)=>sampleId(i)===(initial.get('sample')||'wrap'));
const readRule = (key,fallback) => initial.has(key)?initial.get(key):fallback;
const badLink = ['v','example','sample','baseline','candidate'].some(k=>initial.getAll(k).length>1 || initial.get(k)==='') ||
  (initial.has('example')&&['sample','baseline','candidate'].some(k=>initial.has(k))) ||
  (initial.has('v')&&initial.get('v')!=='1') || (initial.has('example')&&initial.get('example')!=='compare') ||
  id<0 || ['baseline','candidate'].some(k=>initial.has(k)&&!modes.includes(initial.get(k)));
let base=badLink?'literal':readRule('baseline','literal'), mode=badLink?'alias':readRule('candidate','alias');
let q=originalQueries[badLink?0:id].q, custom=[], importText='', message='', open=false;
let inspect = initial.has('candidate')&&!badLink ? mode : 'wide';
let showInvalidLink=badLink;
function cleanAddress(){
  const url=new URL(location.href);
  for(const key of [...url.searchParams.keys()]){
    if(key==='lang'&&['en','zh'].includes(url.searchParams.get(key)))continue;
    if(key==='palette'&&['frost','copper','mist','indigo'].includes(url.searchParams.get(key)))continue;
    url.searchParams.delete(key);
  }
  return url;
}
if(badLink)history.replaceState(history.state,'',cleanAddress());
const matches = row => row.q.toLowerCase()===q.trim().toLowerCase();
const targetRank = (list,expected) => list.findIndex(r=>r.dish.id===expected)+1;
const rankText = n => n ? t('第 '+n+' 名','#'+n) : t('未召回','Not found');
function share(){
  const idx=originalQueries.findIndex(matches);
  const url=cleanAddress();
  if(idx>=0&&!custom.length){
    Object.entries({v:'1',sample:sampleId(idx),baseline:base,candidate:mode}).forEach(([k,v])=>url.searchParams.set(k,v));
  }
  copyFlags(url);
  history.replaceState(history.state,'',url);
  showInvalidLink=false;
  $('notice').hidden=true;
}
function report(){
 const rows=compare(menu(),judgments(),base,mode);
 return {isolatedExperiment:experimentReport(),source:'Demonstration menu and labeled examples, including any user edits. Not live orders.',baseline:rules[base],candidate:rules[mode],menu:menu(),query:q,rows};
}
function explanation(result,expected,rule){
  if(!q.trim())return t('输入菜名，或恢复示例。','Enter a dish or restore the sample.');
  if(!result.length)return t('没有匹配，试试另一个拼法。','No match. Try a different spelling.');
  if(!expected)return t('该查询没有人工标注，只展示候选。','No target label. Only matches are shown.');
  const top=result[0].dish, wanted=result.find(r=>r.dish.id===expected)?.dish;
  if(rule==='wide' && top.id!==expected && wanted?.form==='wrap' && top.form==='wrap')
    return t('同时放宽了候选范围和排序。'+top.zh+'的示例热度 '+top.orders+' 高于'+wanted.zh+'的 '+wanted.orders+'。','Both eligibility and sorting changed. '+top.en+' ('+top.orders+') outranks '+wanted.en+' ('+wanted.orders+') by sample popularity.');
  if(rule==='alias' && top.id===expected){
    const alternative=search(menu(),q,'wide')[0]?.dish;
    if(alternative?.form==='wrap'&&top.form==='wrap'&&alternative.id!==top.id){
      return t(top.zh+'排回第一。放宽到所有卷类时，热度更高的'+alternative.zh+'会排在它前面。',
        top.en+' is first. Including all wraps promotes the more popular '+alternative.en+' above it.');
    }
  }
  if(rule==='alias' && !search(menu(),q,'literal').length && top.id===expected)
    return t('别名补上了拼写差异。只有目标菜符合全部词项。','The alias bridges the spelling gap. The intended dish matches every term.');
  return t('当前第一名是'+top.zh+'，匹配原因是'+reasons(result[0].reason)+'。','First: '+top.en+' · '+reasons(result[0].reason)+'.');
}
function renderResults(){
  const data=menu(), queries=judgments(), ls=labels();
  const target=queries.find(matches)?.id;
  const getDish=id=>data.find(x=>x.id===id);
  const name=id=>{const d=getDish(id);return d?t(d.zh,d.en):t('无结果','No result');};
  const result=Object.fromEntries(modes.map(rule=>[rule,search(data,q,rule)]));
  const stats=modes.map(rule=>{
    const ranks=queries.map(row=>targetRank(search(data,row.q,rule),row.id));
    return {rule,hit:ranks.filter(Boolean).length,first:ranks.filter(n=>n===1).length};
  });
  const rows=compare(data,queries,base,mode);
  const won=rows.filter(r=>r.status==='won'), lost=rows.filter(r=>r.status==='lost');
  const summary=ls[base]+' → '+ls[mode];
  $('expected').innerHTML=target
    ? `<small>${custom.length?t('我的菜单 · 标注','Edited · target'):t('原创菜单 · 目标','Sample · target')}</small><bdi>${esc(name(target))}</bdi><bdi dir="rtl" lang="ar">${esc(getDish(target)?.ar)}</bdi>`
    : t('自由查询 · 未标注，不判对错','Free search · no label, no verdict');
  const opened=new Set([...$('menus').querySelectorAll('details[open]')].map(el=>el.dataset.rule));
  $('menus').innerHTML=modes.map(rule=>{
    const items=result[rule],rank=targetRank(items,target);
    const verdict=target?rankText(rank):t(items.length+' 个结果',items.length+' found');
    return `<details class="menu-column" data-rule="${rule}" data-active="${inspect===rule}" ${opened.has(rule)?'open':''}>
      <summary><span>${ls[rule]}</span><b class="rank" data-rank="${target?rank:'unlabeled'}">${verdict}</b>
      <small>${items.length?t('首位 · ','First · ')+esc(name(items[0].dish.id)):t('没有符合全部词项的菜','No dish matched every term')}</small></summary>
      ${items.length?'<ol>'+items.map(({dish,reason})=>`<li><bdi>${esc(name(dish.id))}</bdi><bdi dir="rtl" lang="ar">${esc(dish.ar)}</bdi>
        <small>${reasons(reason)}${rule==='wide'&&dish.form==='wrap'?t(' · 热度 ',' · Popularity ')+dish.orders:''}</small></li>`).join('')+'</ol>':'<p>'+t('可改拼写或使用别名。','Try another spelling or include aliases.')+'</p>'}
      </details>`;
  }).join('');
  $('reason').textContent=ls[inspect]+' · '+explanation(result[inspect],target,inspect);
  const hasChoices=result.wide.length || result.alias.length;
  $('spotlight').textContent=!hasChoices?t('恢复鸡肉卷示例','Restore sample'):inspect==='wide'?t('只补别名，不扩到同类','Try aliases only'):t('放宽到卷类，按热销排','Rank all wraps by popularity');
  $('aggregate').innerHTML=`<caption>${custom.length?t('已含自带菜单及其别名','Includes your menu and labels'):t('原创菜单 · 人工标注','Original menu · human labels')} · ${queries.length} ${t('条查询','queries')}</caption>
    <thead><tr><th>${t('规则','Rule')}</th><th>${t('目标被召回','Found')}</th><th>${t('首位正确','Correct #1')}</th></tr></thead>
    <tbody>${stats.map(({rule,hit,first})=>`<tr><th>${ls[rule]}</th><td>${hit}/${queries.length}</td><td>${first}/${queries.length}</td></tr>`).join('')}</tbody>`;
  $('base').value=base;$('mode').value=mode;
  for(const b of document.querySelectorAll('[data-pair]'))b.setAttribute('aria-pressed',String(b.dataset.pair===base+':'+mode));
  $('totals').innerHTML=`<b>${summary}</b><span>+${won.length} ${t('首位改善','gained at #1')}</span><span>−${lost.length} ${t('首位变差','lost at #1')}</span>`;
  $('breakdown').textContent=lost.some(matches)&&lost.length>1?t('另有 '+(lost.length-1)+' 条也丢掉了首位','Another '+(lost.length-1)+' queries lost first place'):t('逐条核对首位变化','Inspect changes to the first result');
  $('changes').innerHTML=won.length+lost.length?[...lost,...won].map(row=>{
    const old=name(row.before[0]), next=name(row.after[0]), status=row.status==='lost';
    const affected=search(data,row.q,status?mode:base);
    const wrong=affected[0]?.dish, goal=getDish(row.expected);
    const why=wrong?.form==='wrap'&&goal?.form==='wrap'&&wrong.orders>goal.orders
      ?t('卷类热销排序 ','Wrap popularity ')+wrong.orders+' > '+goal.orders
      :wrong?t('规则改变了首位','Top match changed'):t('拼写匹配范围改变','Spelling coverage changed');
    return `<button class="change-row" data-q="${esc(row.q)}" aria-current="${matches(row)}">
      <bdi>${esc(row.q)}</bdi><span>${esc(old)} → ${esc(next)}</span>
      <small>${t('目标 ','Target ')}${esc(goal?t(goal.zh,goal.en):'')} · ${why}</small>
      <b>${status?'−':'+'}</b></button>`;
  }).join(''):'<p>'+t('这批查询首位是否正确的判断没有变化。','First-place accuracy is unchanged for this set.')+'</p>';
  $('changes').querySelectorAll('button').forEach(button=>button.onclick=()=>choose(button.dataset.q,true));
}
function choose(value,focus=false){
 q=value; $('query').value=q; inspect=mode; share();renderResults();
 if(focus){$('query').focus({preventScroll:true});$('query').scrollIntoView({block:'center'});}
}
function setPair(a,b){base=a; mode=b;inspect=b;share();renderResults();}
function render(){
 const ls=labels();
 const options=Object.entries(ls).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
 $('app').innerHTML=`<p id="notice" role="status" ${showInvalidLink?'':'hidden'}>${t('链接中的样例或规则不可用，已打开默认样例。','Invalid sample or rules. Showing the default example.')}</p>
 <section class="order-pad"><div class="ticket-line"><label>${t('试搜一道菜','Search the menu')}
 <input id="query" dir="auto" maxlength="160" value="${esc(q)}" autocomplete="off"></label>
 <div id="expected"></div></div>
 <div id="menus"></div>
 <div class="test-line"><p id="reason" role="status"></p><button id="spotlight" class="primary"></button></div>
 </section>
 <div class="examples"><a class="open-split" href="#rule-lab">${t('拆开验证召回与排序 ↓','Test ranking and reach ↓')}</a>${['shawerma chicken wrap','falafel wrap','صحن شاورما دجاج'].map(v=>`<button dir="auto" data-example="${v}">${v}</button>`).join('')}</div>
 <section class="menu-split" id="rule-lab"></section>
 <section class="comparison"><div><h2>${t('换一条规则，谁被挤下去了？','Who lost the top spot?')}</h2>
 <table id="aggregate"></table><p class="footnote">${t('召回只看有没有找到目标菜。首位正确还要求它排第一。','A dish can be present in the results without ranking first.')}</p></div>
 <div class="pairs"><div class="pair-select"><label>${t('基准','Baseline')}<select id="base">${options}</select></label><label>${t('对照','Challenger')}<select id="mode">${options}</select></label></div>
 <div class="shortcuts">${pairs.map(([a,b])=>`<button data-pair="${a}:${b}">${ls[a]} → ${b==='wide'?t('放宽','All wraps'):ls[b]}</button>`).join('')}</div>
 <p id="totals" role="status"></p><h3 id="breakdown"></h3><div id="changes"></div></div></section>
 <footer class="custom-menu"><details ${open?'open':''} id="imports"><summary>${t('带入我的菜单','Add my menu')}</summary>
 <label>${t('每行填「菜名 | 别名，别名」。别名将标注为该菜的查询。','One dish per line: name | alias, alias. Each alias is labeled as a query for that dish.')}
 <textarea id="importText" rows="4" placeholder="Mushroom pita | mushroom pocket">${esc(importText)}</textarea></label>
 <button id="import">${t('应用菜单','Apply menu')}</button><p role="status" id="importMsg">${esc(message)}</p></details>
 <button id="export">${t('导出这组规则与逐条对照','Export this comparison')} ↓</button></footer>`;
 experiment($('rule-lab'),share);
 $('query').oninput=e=>{q=e.target.value;share();renderResults();};
 for(const button of $('app').querySelectorAll('[data-example]'))button.onclick=()=>choose(button.dataset.example);
 $('spotlight').onclick=()=>{
   if(!search(menu(),q,'wide').length&&!search(menu(),q,'alias').length){choose(originalQueries[0].q);return;}
   // The action changes the challenger. Keep first-place counts and its reference in sync.
   if(inspect==='wide') setPair('literal','alias');
   else setPair('alias','wide');
 };
 for(const button of $('app').querySelectorAll('[data-pair]'))button.onclick=()=>setPair(...button.dataset.pair.split(':'));
 $('base').onchange=e=>setPair(e.target.value,mode);
 $('mode').onchange=e=>setPair(base,e.target.value);
 $('imports').ontoggle=e=>{open=e.target.open;};
 $('importText').oninput=e=>{importText=e.target.value;};
 $('import').onclick=()=>{try{
   custom=parseMenu(importText);
   message=t('已应用 '+custom.length+' 条菜单修改。','Applied '+custom.length+' menu edits.');
   choose(custom[0].aliases[0]);
 }catch(error){message=t('格式有误，保留之前的菜单。请检查行数和分隔符。','Check row count and separators. The last valid menu remains active.');}
 $('importMsg').textContent=message;};
 $('export').onclick=()=>download('menu-rule-comparison.json',JSON.stringify(report(),null,2),'application/json');
 renderResults();
}
startPage(render);
