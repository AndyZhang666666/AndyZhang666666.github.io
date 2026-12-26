import {sample} from './scenes.mjs';
import {labels} from './labels.mjs?v=2';
import {initial,steps} from './policy-model.mjs';
import {presets,startingTrial,experiment} from './trial-model.mjs';

const idText=id=>String(id).padStart(2,'0');
export function mountBlind(root,readPolicy){
  let lang,source,run,marks={},stage='pick',flipped=false,answer='',version='';
  const t=(zh,en)=>lang==='en'?en:zh;
  const word=pair=>t(...pair);
  const post=id=>sample.items.find(p=>p.id===id);
  const title=id=>word(post(id).title);
  const fmt=ids=>ids.map(i=>idText(i)+' '+title(i)).join(t('、',', '))||t('无','None');
  const actions=()=>({save:t('收藏','Save'),skip:t('划走','Skip'),day:t('过一天','Next day')});
  const btn=(action,label,on,extra='')=>'<button type="button" data-act="'+action+'" '+(on==null?'':'aria-pressed="'+on+'" ')+extra+'>'+label+'</button>';
  const img=id=>'<img alt="" loading="lazy" width="128" height="82" src="art/'+idText(id)+'.webp">';
  const selected=val=>sample.items.filter(x=>marks[x.id]===val).map(x=>x.id);
  const stateLabel=()=>{
    const s=run.state;
    return [s.scenario==='regular'?t('常看','Frequent'):t('偶尔看','Occasional'),s.choice==='original'?t('保留完播','Watch counted'):word(labels[s.choice]),word(labels[s.day])+(run.events.includes('day')?t('起 · 已过 ',' + ')+run.events.filter(a=>a==='day').length+t(' 天',' day(s)'):'')].join(' · ');
  };
  function rule(){
    const p=run.policy;
    if(!p)return t('原屏与本次反馈对照','Original vs. feedback');
    return t('两屏沿用同一反馈。原规则完播 +10、隔天全留、不限同类。新规则完播 +','Same feedback. Original: +10, keep all, no cap. Test: +')+p.boost+t('，隔天保留 ',' / overnight ')+p.keep+'%'+t('，同类上限 ',' / topic cap ')+p.limit+
      (run.state.choice==='excludeWatch'?t('。本次完播已忽略，两屏从零加分开始。',' · This watch was ignored for both.'):'');
  }
  const legend=()=>t('虚构内容 · 只比较你标过的帖子。选择留在本页，刷新后清空。','Sample posts · Only labeled posts count. Choices clear on refresh.');
  function setup(){
    const yes=selected(1).length,no=selected(-1).length;
    return '<div class="blind-settings"><div class="blind-context">'+
      presets.map((p,i)=>btn('preset'+i,word(p.title),['scenario','choice','day'].every(k=>p[k]===run.state[k]))).join('')+
      '</div><div class="blind-meta">'+stateLabel()+' · '+(run.policy?t('规则对照','Compare policies'):t('反馈对照','Compare feedback'))+'</div></div>'+
      '<div class="blind-picks">'+sample.items.map(({id})=>'<article>'+img(id)+'<div><b>'+title(id)+'</b><div>'+[1,-1].map(v=>btn((v===1?'want':'avoid')+id,v===1?t('想看','Keep'):t('略过','Skip'),marks[id]===v,'aria-label="'+title(id)+' '+(v===1?t('想看','Keep'):t('略过','Skip'))+'"')).join('')+'</div></div></article>').join('')+
      '</div><div class="blind-cta"><span role="status">'+t('想看 ','Keep ')+yes+t(' · 略过 ',' · Skip ')+no+'</span>'+btn('clear',t('清空标记','Clear'))+btn('start',t('开始盲选 →','Compare →'),null,'class="blind-primary" '+(yes+no?'':'disabled'))+'</div>';
  }
  function compare(data){
    const lineUp=flipped?[data.b,data.a]:[data.a,data.b];
    return '<div class="blind-pair">'+lineUp.map((list,i)=>'<section><h3>'+t('第 '+(i+1)+' 屏','Feed '+(i+1))+'</h3>'+list.map((id,idx)=>'<div><span>'+idText(idx+1)+'</span>'+img(id)+'<b>'+title(id)+'</b></div>').join('')+btn('vote'+i,t('我选这屏','I prefer this'),null,'class="blind-primary"')+'</section>').join('')+'</div>'+
      '<div class="blind-cta">'+btn('edit',t('修改标记','Edit labels'))+btn('tie',t('都可以','Either'))+btn('neither',t('都不喜欢','Neither'))+'</div>';
  }
  function describe(data){
    const name=i=>[t('原屏','Original'),run.policy?t('调整规则','New rules'):t('反馈后','With feedback')][i];
    const vote=data.same?t('两屏内容和顺序相同，无法比较优劣。','Identical order and items. No preference test.') :
      answer==='tie'?t('两屏都可以','Either works'):answer==='neither'?t('两屏都不喜欢','Neither works'):
      t('你选了第 '+(answer+1)+' 屏 · ','You picked feed '+(answer+1)+' · ')+name(flipped?1-answer:answer);
    const lines=[[data.left,data.a],[data.right,data.b]].map(([m,ids],i)=>({
      name:name(i),list:ids.map(idText).join(' · '),
      summary:[t('命中 ','Wanted ')+m.hits.length,t('漏掉 ','Missed ')+m.misses.length,t('误留 ','Unwanted ')+m.unwanted.length].join('　'),
      details:[t('命中 ','Wanted ')+fmt(m.hits),t('漏掉 ','Missed ')+fmt(m.misses),t('误留 ','Unwanted ')+fmt(m.unwanted)]
    }));
    const changes=[[t('误伤','Wanted but lost'),data.collateral],[t('找回','Recovered'),data.recovered],[t('移除不想看的','Removed unwanted'),data.avoided],[t('新带入不想看的','New unwanted'),data.introduced]].filter(([,ids])=>ids.length);
    const insight=run.state.choice==='muteAuthor'&&!run.policy&&data.collateral.includes(4)?
      t('摄影和露营来自同一位作者。只想少看露营，可以改试「今天看够了」。','The photographer also posts about camping. Try pausing camping instead.'):
      data.same?t('换一组条件再试，或保留这次无差异的记录。','Change the conditions or keep this no-difference result.'):
      !data.a.some(id=>!data.b.includes(id))?t('六条内容都还在，只有先后顺序变了。','The same six items were reordered.'):
      !changes.length?t('替换只发生在未标记的帖子里。','Only unlabeled items changed.'):
      t('偏好和命中数可能不同。排在前面的内容也会影响选择。','Order can change your preference even with the same hit count.');
    return {vote,lines,changes,insight};
  }
  function trace(){
    return run.events.map(x=>actions()[x]).join(' → ')||t('未追加动作','No follow-up actions');
  }
  function result(data){
    const {vote,lines,changes,insight}=describe(data);
    return '<div class="blind-result"><h3>'+vote+'</h3><p>'+stateLabel()+'</p><div class="blind-metrics">'+lines.map((l,i)=>'<div><b>'+l.name+'</b> '+l.summary+'<div>'+[data.a,data.b][i].map(id=>'<span data-opinion="'+(marks[id]||0)+'">'+img(id)+'<small>'+idText(id)+(marks[id]===1?' ✓':marks[id]===-1?' ×':'')+'</small></span>').join('')+'</div></div>').join('')+
      '</div>'+changes.map(([label,ids])=>'<p class="blind-find"><strong>'+label+'</strong>'+fmt(ids)+'</p>').join('')+
      '<p>'+insight+'</p><details><summary>'+t('逐条核对','Check each item')+'</summary>'+lines.map(l=>'<b>'+l.name+' · '+l.list+'</b><p>'+l.details.join('<br>')+'</p>').join('')+'<p>'+rule()+'</p></details></div>'+
      '<div class="blind-cta">'+btn('edit',t('重新标记','Edit picks'))+btn('download',t('下载盲选记录 ↓','Download results ↓'),null,'class="blind-primary"')+'</div>';
  }
  function controls(){
    return '<div class="blind-tune"><b>'+t('接着试一次','Try another round')+'</b><p>'+t('再搜到露营时，收藏加 8 分，划走减 8 分。过一天会按规则衰减，当日暂停到期。','In search, saving camping adds 8 and skipping subtracts 8. A day applies decay and expires a pause.')+'</p><p>'+trace()+' · '+run.events.length+'/'+steps+'</p><div>'+
    Object.entries(actions()).map(([k,v])=>btn(k,v,null,run.events.length>=steps?'disabled':'')).join('')+btn('back',t('撤回一步','Undo'),null,run.events.length?'':'disabled')+'</div><div>'+
    btn('mode',run.policy?(run.state.choice==='original'?t('忽略本次完播','Ignore this watch'):t('改测反馈','Compare feedback')):t('试试同类限两条','Cap at two'))+
    '<a href="#policy">'+t('自己调规则 ↓','Tune rules ↓')+'</a></div></div>';
  }
  function snapshot(){
    const passed=run.events.includes('day');
    return experiment({...run.state,day:passed?'tomorrow':run.state.day},marks,run.events,run.policy);
  }
  function save(){
    const {vote,lines,changes,insight}=describe(snapshot());
    const s=['# '+t('下一屏 · 我的盲选','Next Six · My picks'),legend(),stateLabel(),rule(),trace(),
      t('想看 ','Wanted ')+fmt(selected(1)),t('略过 ','Skip ')+fmt(selected(-1)),vote,
      ...lines.flatMap(l=>['## '+l.name,l.list,l.summary,...l.details]),...changes.map(([label,ids])=>label+' · '+fmt(ids)),insight,
      t('本次个人选择不代表线上满意度。','A personal choice cannot establish real-world satisfaction.'),'https://andyzhang666666.github.io/next-screen/#blind'].join('\n\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([s],{type:'text/markdown;charset=utf-8'}));a.download='next-six-personal.md';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  function paint(focus){
    const data=snapshot();
    const heading=stage==='pick'?t('你真想看哪几条？','What would you keep?'):stage==='vote'?t('下一屏，你更想刷哪组？','Which feed would you open?'):t('推荐读懂你了吗？','Did it get you right?');
    root.innerHTML='<div class="blind-title"><div><small>'+t('个人盲选　/　九选六','BLIND TRIAL　/　SIX OF NINE')+'</small><h2 tabindex="-1">'+heading+'</h2></div><p>'+
      (stage==='pick'?t('先标一条想看或想跳过的，再选一屏。没标过的留空。','Label at least one post, then choose a feed. Leave the rest blank.'):stage==='vote'?t('两组顺序随机分配。先凭直觉挑，选完再看原因。','The sides are shuffled. Pick first, then see the rules.'):legend())+'</p></div>'+
      (stage==='pick'?setup():stage==='vote'?compare(data):result(data))+
      (stage==='result'||(stage==='pick'&&run.events.length)?controls():'')+
      (stage==='pick'?'<p class="blind-disclaimer">'+legend()+'</p>':'');
    if(focus==='heading'){
      root.querySelector('h2').focus({preventScroll:true});root.scrollIntoView({block:'start'});
    }else if(focus)root.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true});
  }
  function reveal(){
    flipped=Math.random()<.5;answer='';stage=snapshot().same?'result':'vote';paint('heading');
  }
  root.onclick=e=>{
    const act=e.target.closest('[data-act]')?.dataset.act;if(!act)return;
    if(act==='download')return save();
    if(act==='start')return reveal();
    if(act==='edit'){stage='pick';return paint('heading');}
    if(act.startsWith('vote')||act==='tie'||act==='neither'){
      answer=act.startsWith('vote')?Number(act.at(-1)):act;stage='result';return paint('heading');
    }
    if(act.startsWith('preset'))run=startingTrial(presets[Number(act.at(-1))]);
    if(act==='clear'){marks={};reset(source);}
    if(act.startsWith('want')||act.startsWith('avoid')){
      const id=Number(act.at(-1)),v=act.startsWith('want')?1:-1;
      marks[id]=marks[id]===v?0:v;
    }
    if(actions()[act]||act==='back'||act==='mode'){
      if(act==='mode'){
        if(run.policy&&run.state.choice==='original')run.state={...run.state,choice:'excludeWatch'};
        run.policy=run.policy?null:{...initial,limit:2};
      }
      else if(act==='back')run.events.pop();
      else if(run.events.length<steps)run.events.push(act);
      if(selected(1).length+selected(-1).length)return reveal();
    }
    paint(act);
  };
  function reset(state){
    source=state;run=startingTrial(state);stage='pick';
  }
  function tune(){
    const custom=readPolicy();if(!custom)return;
    run={...custom,state:{...source,scenario:custom.scenario}};
    stage='pick';paint('heading');
  }
  return {tune,update(state,language){
    lang=language;
    if(JSON.stringify(state)!==version){reset(state);version=JSON.stringify(state);}
    paint();
  }};
}
