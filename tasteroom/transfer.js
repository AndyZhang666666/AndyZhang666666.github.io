import {t,valueName} from './studies.js?v=20261218-4';
import {OPTIONS} from './engine.js?v=20261218-v3';
import {paintedPair,comparisonIsCurrent} from './experiments.js?v=20261218-v3';
import {artworkLayout} from './artwork.js?v=20261218-v3';
import {checkPaint} from './paint.js?v=3';
import {sheet} from './proof.js?v=3';

const examples=[
  ['personal',['周末相约','屋顶放映夜','带一张毯子，和朋友一起看场电影。','周六 19:30 · 南楼露台'],['Weekend club','Rooftop cinema','Bring a blanket and a friend.','Sat 19:30 · South terrace']],
  ['event',['春季新品','第一炉面包','出炉之前，先来闻闻春天。','周日 09:00 · 河岸面包房'],['Spring launch','First bake','Fresh bread for the first day of spring.','Sun 09:00 · River Bakery']],
  ['work',['月度会议','产品回顾','本月进展、客户反馈与下月安排。','周一 10:00 · 会议室 A'],['Monthly meeting','Product review','Progress, customer notes and next steps.','Mon 10:00 · Room A']]
];
export const sceneName=k=>t(...({personal:['个人活动','Personal'],event:['商业活动','Campaign'],work:['工作汇报','Work'],global:['全局','All scenes']})[k]);
export const label=(key,v)=>valueName(v,OPTIONS[key][v]);
export function transferPlan(choices,target){
  const rules=new Map();
  for(const [i,v] of choices.entries()){
    if(!v)continue;
    const key=examples[i][0],scope=key==='event'?target:key;
    if(!['personal','work'].includes(scope))return {error:t('请先指定商业活动的保存范围。','Choose where to save the campaign choice.')};
    if(rules.has(scope)&&rules.get(scope).value!==v)return {error:t('同一范围选了两种结果，请调整其中一项或跳过。','Two choices disagree in the same scope. Change or skip one.')};
    if(!rules.has(scope))rules.set(scope,{value:v,sources:[]});
    rules.get(scope).sources.push(key);
  }
  return {rules};
}
export function openTransfer(room,comparison,side,commit){
  const d=comparison.dimension,chosen=side==='a'?0:1;
  const choices=[null,null,null],checks=[];
  let scene=0,iteration=0;
  const $=sheet('transfer',t('换个场合，你还会这样选吗？','Would you choose it again?'),`
    <div class="trial-content">
      <div class="trial-nav">${examples.map(([key],i)=>'<button data-scene="'+i+'">'+sceneName(key)+'</button>').join('')}</div>
      <p id="trialPrompt"></p>
      <div id="trialPair"></div>
      <div class="trial-bottom">
        <button id="passScene">${t('跳过此项','Skip this one')}</button>
        <label id="mapping" hidden>${t('商业活动存入','Save campaign to')}
          <select id="campaignScope"><option value="">${t('选择范围','Select scope')}</option><option value="personal">${sceneName('personal')}</option><option value="work">${sceneName('work')}</option></select>
        </label>
        <button id="nextScene">${t('下一场合 →','Next scene →')}</button>
      </div>
      <div class="proof-actions"><div id="trialSummary" role="status"></div><button id="acceptTrial" class="ink-button" hidden>${t('确认保存','Save rules')}</button></div>
    </div>`);
  const dialog=$('.trial-content').closest('dialog');
  const plan=()=>transferPlan(choices,$('#campaignScope').value);
  function summary(){
    const {error,rules}=plan();
    $('#mapping').hidden=!choices[1];
    $('#acceptTrial').hidden=!!error||!rules?.size||$('#trialPair').getAttribute('aria-busy')==='true';
    for(const b of dialog.querySelectorAll('[data-scene]')){
      const i=+b.dataset.scene;
      b.setAttribute('aria-pressed',i===scene);
      b.textContent=sceneName(examples[i][0])+(choices[i]?' ✓':'');
    }
    $('#trialSummary').textContent=error||(!rules.size?t('试选不会改动原海报。选中后在这里确认保存范围。','Your poster stays intact. Review selected rules here.'):[...rules].map(([scope,{value}])=>{
      const old=room.memories.find(m=>m.dimension===d&&m.status==='active'&&m.context===scope&&!m.id.startsWith('once_'));
      return sceneName(scope)+'  '+(old?label(d,old.preference)+' → ':'＋ ')+label(d,value);
    }).join('   /   '));
    for(const b of dialog.querySelectorAll('[data-pick]'))b.setAttribute('aria-pressed',choices[scene]===comparison.variants[b.dataset.pick][d]);
  }
  async function draw(i){
    scene=i;
    const ticket=++iteration;
    const copy=t(examples[i][1],examples[i][2]);
    const work={...room,draftContent:copy,artwork:{...room.artwork,details:{when:'',where:'',action:''}}};
    const pair=paintedPair(work,comparison,copy);
    const root=$('#trialPair');
    root.setAttribute('aria-busy','true');
    root.textContent=t('正在核对差异…','Checking differences…');
    $('#trialPrompt').textContent=t('沿用刚选的','You tried ')+label(d,comparison.variants[chosen][d])+t('，还是换另一种？',' — keep it here?');
    summary();
    checks[i]=comparison.variants.every(canvas=>artworkLayout({...work,canvas},copy).ok)&&await checkPaint(pair)==='different';
    if(ticket!==iteration||!dialog.open)return;
    root.setAttribute('aria-busy','false');
    root.replaceChildren();
    summary();
    if(!checks[i]){
      root.textContent=t('这组示例没有可核对的差异或文字放不下，请跳过。','No suitable comparison here. Skip this example.');
      return;
    }
    for(const n of [chosen,1-chosen]){
      const b=document.createElement('button');
      b.dataset.pick=n;
      b.innerHTML=pair[n]+'<span>'+(n===chosen?t('沿用','Keep'):t('换成','Use'))+' · '+label(d,comparison.variants[n][d])+'</span>';
      b.onclick=()=>{choices[i]=comparison.variants[n][d];summary();};
      root.append(b);
    }
    summary();
  }
  for(const b of dialog.querySelectorAll('[data-scene]'))b.onclick=()=>draw(+b.dataset.scene);
  $('#nextScene').onclick=()=>draw((scene+1)%3);
  $('#passScene').onclick=()=>{choices[scene]=null;draw((scene+1)%3);};
  $('#campaignScope').onchange=summary;
  $('#acceptTrial').onclick=()=>{
    const {rules}=plan();
    if(!rules?.size||choices.some((v,i)=>v&&!checks[i])||!comparisonIsCurrent(room,comparison))return;
    commit(()=>{
      for(const [scope,{value,sources}] of rules){
        const memory=room.upsert(d,value,'explicit',scope,'跨场景对照，经本人确认，仅保存所选范围。');
        memory.evidence={method:'scene-check',dimension:d,scenes:sources,options:comparison.variants.map(v=>v[d]),chosen:value};
        room.log('scene_check',{dimension:d,scope,memory_id:memory.id});
      }
    });
    dialog.close();
    document.querySelector('#showBrain').focus({preventScroll:true});
  };
  draw(0);
}
