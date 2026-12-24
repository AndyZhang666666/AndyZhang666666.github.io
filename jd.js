import {lookup} from './assets/task-search.mjs?v=20261224-next';
import {quickTasks} from './content/resume-profile.mjs';
const sampleTitle=(id)=>quickTasks.find(row=>row[0]===id)?.[lang()+1];

const input=document.querySelector('#jdInput'), result=document.querySelector('#jdResult');
const submit=document.querySelector('#jdRun'), announcement=document.querySelector('#taskAnnouncement');
const examples=[...document.querySelectorAll('[data-task]')];
const lang=()=>document.documentElement.lang==='en'?1:0;
const phrase=(zh,en)=>[zh,en][lang()];
const node=(tag,txt,cls)=>{const el=document.createElement(tag);el.textContent=txt;if(cls)el.className=cls;return el;};
let active='', submitted=false;
const paths=[
  ['企业数字员工','Digital worker'],
  ['复核评分','LLM judge'],
  ['视频创作','Video creation'],
  ['用户增长','User growth'],
  ['套餐毛利','Bundle margin']
];
function destination(task){
  const url=new URL(task.url,location.origin);
  if(lang() && (url.pathname==='/' || /^\/(cases|demos|pricing-model-sim|agent-bench|rag-lab|studio|llm-output-eval|bundle-lab)\//.test(url.pathname)))url.searchParams.set('lang','en');
  if(task.id==='catalog-first-flight'||task.id==='catalog-next-screen'){
    url.searchParams.set('lang',lang()?'en':'zh');
    const {palette}=document.documentElement.dataset;
    if(['frost','copper','mist','indigo'].includes(palette))url.searchParams.set('palette',palette);
  }
  return url.pathname+url.search+url.hash;
}
function showChoices(){
  const title=phrase('选一个更具体的方向试试','Try a more specific task');
  result.append(node('h3',title));
  const picks=node('div','','task-directions');
  picks.setAttribute('role','group');
  picks.setAttribute('aria-label',title);
  for(const pair of paths){
    const button=node('button',pair[lang()]);
    button.type='button';
    button.onclick=()=>{
      input.value=button.textContent;
      active='';
      run();
      result.querySelector('a')?.focus({preventScroll:true});
    };
    picks.append(button);
  }
  result.append(picks);
  const link=node('a',phrase('浏览全部作品 →','Browse all work →'));
  link.href=lang()?'/works/?lang=en':'/works/';
  result.append(link);
}
function setControls(){
  submit.disabled=!input.value.trim();
  for(const button of examples)button.setAttribute('aria-pressed',String(button.dataset.task===active));
}
function render(){
  setControls();
  result.replaceChildren();result.hidden=!submitted;announcement.textContent='';
  if(!submitted)return;
  const {items,missing,limitations,gaps}=lookup(input.value),index=lang(),copyLines=[];
  if(items.length)result.append(node('strong',phrase('找到 '+items.length+' 份相关材料',items.length+' relevant '+(items.length===1?'result':'results')),'task-count'));
  for(const {label,neighbor} of gaps){
    const reason=phrase('暂无直接作品 · ','No direct example · ')+label[index];
    const text=phrase('可参考相邻任务 · ','Related task · ')+neighbor.title[index];
    const gap=node('div','','task-note task-gap'),a=node('a',text+' ↗');
    a.href=destination(neighbor);
    gap.append(node('strong',reason),a);result.append(gap);
    copyLines.push(reason,text,new URL(a.href,location.origin).href,'');
  }
  for(const {task,parts} of items){
    const row=node('article','','task-result-row');
    const body=node('div','');
    body.append(node('small',task.kind[index]),node('h3',task.owner?task.name[index]+' · '+task.title[index]:task.name[index]),node('p',task.desc[index]));
    body.append(node('p',phrase('对应任务 · ','Task · ')+parts.join(' / '),'task-context'));
    const action=task.owner?phrase('看经历','View experience'):task.url.startsWith('/cases/')||task.url.includes('/works/#')?phrase('读案例','Read case'):phrase('直接体验','Open demo');
    const link=node('a',action+' ↗');link.href=destination(task);
    if(index===1&&['growth','decision-lab'].includes(task.id))body.append(node('small','Tool interface in Chinese'));
    row.append(body,link);result.append(row);
    copyLines.push(task.name[index]+' · '+task.kind[index],parts.join(' / '),task.desc[index],link.href,'');
  }
  function note(message){result.append(node('p',message,'task-note'));copyLines.push(message);}
  if(items.some(({task})=>task.id==='catalog-first-flight'))note(phrase('独立模拟可体验，过往广告经历另列。','Try the independent simulation. Past advertising work is listed separately.'));
  if(limitations.length)note(phrase('可查看跨语言召回规则与匹配纠错。独立训练或调优排序、召回模型的经历暂无公开材料。','Available evidence covers multilingual retrieval rules and matching decisions. Independent training or tuning of ranking and retrieval models has no public case here.'));
  if(items.some(({task})=>task.id==='agent') && /版本回退|回滚|roll\s?back/i.test(input.value)){
    note(phrase('工单案例可核对人工批准、版本冲突和中断恢复。已提交的变更不会自动回滚。',
      'The ticket example covers approvals, version conflicts and recovery. It does not undo committed changes.'));
  }
  if(missing.length && items.length)note(phrase('尚未找到公开材料 · ','No public material found for · ')+missing.join(' / '));
  if(!items.length){
    note(phrase('没有找到直接对应的材料。你可以补充任务或场景。','No direct match. Add a task or a scenario.'));
    showChoices();
  }
  else{
    const copy=node('button',phrase('复制结果和链接','Copy results and links'),'jd-copy');
    copy.type='button';
    copy.onclick=async()=>{const contents=copyLines.join('\n');try{await navigator.clipboard.writeText(contents);copy.textContent=phrase('已复制','Copied');}catch{const field=node('textarea','');field.value=contents;field.readOnly=true;field.setAttribute('aria-label',phrase('手动复制结果','Copy results manually'));copy.replaceWith(field);field.select();}};
    result.append(copy);
  }
  announcement.textContent=items.length?phrase('已更新相关材料','Evidence updated'):phrase('没有找到相关材料','No relevant material found');
}
function remember(){
  history.replaceState({...history.state,taskSearch:{value:input.value,active,submitted}},'');
}
function run(){
  submitted=!!input.value.trim();render();remember();
  if(!submitted)return;
  result.tabIndex=-1;
  result.focus({preventScroll:true});
  const box=result.getBoundingClientRect();
  const available=window.visualViewport?.height||innerHeight;
  const end=result.querySelector('a')?.getBoundingClientRect().bottom??box.bottom;
  if(box.top<78||box.top>available*.46||end>available-48)result.scrollIntoView({block:'start'});
}
document.querySelector('#taskForm').onsubmit=e=>{e.preventDefault();run();};
examples.forEach(b=>b.onclick=()=>{active=b.dataset.task;input.value=sampleTitle(active);run();});
input.oninput=()=>{const hadResult=submitted;active='';submitted=false;render();if(hadResult)remember();};
window.addEventListener('pagehide',remember);
document.querySelector('#jdClear').onclick=()=>{input.value='';active='';submitted=false;render();remember();input.focus();};
new MutationObserver(()=>{if(active)input.value=sampleTitle(active);render();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-palette']});
const saved=history.state?.taskSearch;
if(saved){active=quickTasks.some(t=>t[0]===saved.active)?saved.active:'';input.value=active?sampleTitle(active):saved.value;submitted=saved.submitted;}
render();

function revealEvidence() {
  const item=document.getElementById(location.hash.slice(1));
  if(item?.id==='resumes'){item.open=true;return;}
  if(!item?.matches('details.evidence-note'))return;
  for(let parent=item.parentElement;parent;parent=parent.parentElement){
    if(parent.tagName==='DETAILS')parent.open=true;
  }
  item.open=true;
  item.querySelector('summary').focus({preventScroll:true});
  item.scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',revealEvidence);
window.addEventListener('load',revealEvidence);
revealEvidence();
