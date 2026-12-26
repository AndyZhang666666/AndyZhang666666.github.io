import { sample } from './scenes.mjs';
import { comparePolicy, initial, control, steps, weight, maxBoost } from './policy-model.mjs';

const postId = id => String(id).padStart(2, '0');
const signed = n => n > 0 ? '+' + n : String(n).replace('-', '−');
const language = lang => (zh,en) => lang === 'en' ? en : zh;

export function explain(scenario, params, events, lang) {
  const t = language(lang);
  const scene = key => key === 'regular' ? t('平时常看','Frequent') : t('偶尔看','Occasional');
  const choice = {
    save: t('收藏露营','Save camping'),
    skip: t('划走露营','Skip camping'),
    day: t('过一天','Next day')
  };
  const rule = t(
    '两组从同一次完播开始，重放相同的后续动作。在搜索页收藏或划走一条露营内容，分别给露营加、减 ' + weight + ' 分。过一天才按比例保留露营信号。最多试六步，随时可撤回。',
    'Both feeds start with the same watch. Save or skip a camping post in search to add or subtract ' + weight + ' points in both. Only a day passing reduces the signal. Undo any of the six steps.'
  );
  const method = t(
    '把当前信号加到露营内容的历史分上，按分数取前六，同分时编号小的优先。某个题材满额就顺延。只比较 B 组设置上限前后的总分，模拟分无法衡量满意度。',
    'Add the signal to camping history scores. Lower IDs break ties. Skip over-quota posts until six qualify. Measure the cap’s effect using only B’s scores, with and without the cap. Sample points do not measure satisfaction.'
  );
  const controlRule = t('完播 +' + control.boost + ' 分，隔天全保留，不限同类。','Watch +' + control.boost + ', full carryover, no cap.');
  const summary = t('完播 +' + params.boost + ' 分，隔天保留 ' + params.keep + '%，同类最多 ' + params.limit + ' 条。',
    'Watch +' + params.boost + ', ' + params.keep + '% daily carryover, up to ' + params.limit + ' per topic.');
  const rows = sample.scenarios.map(({key}) => ({key,...comparePolicy(key,params,events)}));
  const current = rows.find(row => row.key === scenario);
  const {a,b,add,drop,moved} = current;
  const topic = item => t(...sample.topics[item.topic]);
  const order = posts => posts.map(item => postId(item.id)).join(' · ');
  const captions = posts => posts.map(item => postId(item.id) + ' ' + topic(item)).join(t('、',', '));
  const change = add.length
    ? t(captions(drop) + ' 让位给 ' + captions(add) + '。',captions(add) + ' in for ' + captions(drop) + '.')
    : moved.length
      ? t('入选内容一样，' + moved.length + ' 条换了位置。','Same six posts, ' + moved.length + ' changed rank.')
      : t('入选和顺序都没变。试试改动同类上限。','Same posts and positions. Try changing the cap.');
  function count(item) {
    return t('露营 ' + item.camping + ' 条 · ' + item.topics + ' 个题材',
      item.camping + ' camping · ' + item.topics + ' topics');
  }
  const points = item => item.posts.map(post => postId(post.id) + ' (' + post.score + ')').join('   ');
  const trace = item => item.trace.map((n,i) => (i ? choice[events[i-1]] : t('完播','Watch')) + ' ' + signed(n)).join(' → ');
  const cost = ({b}) => b.cost
    ? t('同类上限让总分少了 ' + b.cost + ' 分', 'Cap costs ' + b.cost + ' points')
    : t('同类上限未损失分数','No points lost to the cap');
  const trade = ({b}) => {
    if (!b.cappedOut.length) return t('上限未改变入选内容。','The cap did not change this feed.');
    const scored = list => list.map(post=>postId(post.id)+' '+topic(post)+t(' ',' · ')+post.score+t(' 分',' pts')).join(t('、',', '));
    return scored(b.cappedOut)+' → '+scored(b.promoted);
  };
  const test = t('实测前先分开两类用户，随机比较两版的快速划走率与次日回访。若常看者更频繁地手动搜回被挤掉的题材，先收窄限额的适用人群。',
    'Test both policies at random within each history group. Track quick skips and next-day returns. Reconsider who gets a cap if frequent viewers search more for displaced topics.');
  const receipt = [
    '# ' + t('下一屏 · 推荐策略复验','The Next Six · Ranking trial'),
    t('虚构样本 · 仅限本地模拟','Fictional data · Local simulation'),
    t('选中的历史','Selected history') + ' · ' + scene(scenario),
    'A · ' + controlRule, 'B · ' + summary,
    'A · ' + trace(a), 'B · ' + trace(b),
    ...rows.flatMap(row => [
      '## ' + scene(row.key),
      'A · ' + count(row.a) + '  \n' + points(row.a),
      'B · ' + count(row.b) + '  \n' + points(row.b),
      t('若 B 不限同类','B without a cap') + ' · ' + order(row.b.unbounded) + '  \n' + trade(row) + '  \n' + cost(row),
    ]),
    '## ' + t('如何复算','How to reproduce'),rule,method,
    t('编号后括号内为模拟分，九条候选的历史分见公开样例。','Parentheses give simulated points. See the public sample for the nine base scores.'),
    'https://github.com/AndyZhang666666/AndyZhang666666.github.io/blob/main/next-screen/scenes.mjs',
    '## ' + t('上线前还要验证','Before a live rollout'), test
  ].join('\n\n') + '\n';
  return {current,rows,change,scene,count,cost,trade,controlRule,rule,method,test,trace,receipt};
}

// Keep an experiment proposal distinct from a measured user outcome.
export function pilotNote(data, target, lang) {
  const t = language(lang);
  if (!target) return t('选定人群后，试验记录会附上你的选择和验证办法。','Choose an audience to include a test plan in your report.');
  if (target === 'hold') return t('暂时保留 A。先收集更多不同兴趣强度的样本，检查哪些内容被误挤掉。','Keep A for now. Check displaced posts across more varied viewing histories.');
  const rows = data.rows.filter(r => target === 'both' || r.key === target);
  const title = target === 'both' ? t('两类分别试','Test both groups separately') : t('先让','Start with ') + data.scene(target).toLowerCase() + t('的人试',' viewers');
  if (rows.every(r => !r.add.length && !r.moved.length)) {
    return title + t('。当前样例中两组的内容与顺序相同。先找出规则会改变推荐的场景，再做线上对照。',
      '. Both policies show the same posts in the same order here. Find a case where the rule changes the feed before testing live.');
  }
  const guard = rows.some(r => r.b.camping < r.a.camping)
    ? t('留意用户是否更常主动搜回露营，或次日更少回来。','Watch for more searches for camping or fewer next-day returns.')
    : t('留意用户是否连续划走同类，或次日更少回来。','Watch for repeated skips on similar posts or fewer next-day returns.');
  return title + t('。在选中的人群内随机分 A、B，比较快速划走率。',' and randomize A/B within each chosen group. Compare quick skips. ') + guard;
}

export function mountPolicy(root) {
  let lang, scenario, source, data;
  let params = {...initial}, events = [], target = '', fingerprint = '', expired = false;
  const el = key => root.querySelector('[data-p="' + key + '"]');
  const t = (...pair) => language(lang)(...pair);
  const set = (key,val) => { if (el(key).textContent !== String(val)) el(key).textContent = val; };
  const pressed = (attr,value) => root.querySelectorAll('[data-p-' + attr + ']').forEach(button =>
    button.setAttribute('aria-pressed',String(button.getAttribute('data-p-' + attr) === String(value))));
  function build() {
    const button = (key,txt) => '<button type="button" data-p="'+key+'">'+txt+'</button>';
    const option = (key, val, text) => '<button type="button" data-p-' + key + '="' + val + '">' + text + '</button>';
    const group = (name, options) => '<div class="ps-switch" role="group" aria-label="'+name+'">'+options+'</div>';
    const row = key =>
      '<div class="ps-row" data-group="'+key+'"><div class="ps-label"><strong>'+ key +'　' +
      (key === 'A' ? t('原规则','Reference') : t('我的规则','My rule')) +
      '</strong><span data-p="count'+key+'"></span></div>' +
      '<ol class="ps-film" aria-label="'+key+'" data-p="film'+key+'"></ol></div>';
    const keep = t('隔天保留','Carry over each day');
    const limit = t('同类上限','Per topic');
    root.setAttribute('aria-labelledby','policy-heading');
    root.innerHTML = `
      <div class="ps-heading">
        <div><h2 id="policy-heading">${t('给新题材留几席？','Make room for discovery?')}</h2>
          <p>${t('从同一次完播重新排，暂不带入上面的反馈。','Start again from the same watch, without the feedback above.')}</p></div>
        ${group(t('选择试验历史','Trial history'),option('history','weekend',t('偶尔看露营','Occasional'))+option('history','regular',t('平时常看','Frequent')))}
      </div>
      <div class="ps-lab">
        <div class="ps-controls">
          <div class="ps-pair"><strong>${t('调整 B 组','Tune B')}</strong>${button('reset',t('重置试验','Reset trial'))}</div>
          <label class="ps-boost"><span>${t('一次完播加几分','Watch bonus')}</span><b data-p="boostValue"></b>
            <input type="range" min="0" max="${maxBoost}" step="1" data-p="boost" aria-label="${t('完播加分','Watch bonus')}">
          </label>
          <div class="ps-pair">${keep}${group(keep,[0,50,100].map(n=>option('keep',n,n+'%')).join(''))}</div>
          <div class="ps-pair">${limit}${group(limit,option('limit',1,t('1 条','1'))+option('limit',2,t('2 条','2'))+option('limit',control.limit,t('不限','Any')))}</div>
          <p class="ps-baseline" data-p="controlRule"></p>
        </div>
        <div class="ps-screen">
          ${row('A')}${row('B')}
          <p class="ps-result" role="status" aria-atomic="true"><strong data-p="change"></strong><span data-p="cost"></span></p>
        </div>
      </div>
      <div class="ps-actions">
        <b>${t('又搜到露营，你会？','More camping in search…')}</b>
        <div class="ps-events">
          ${button('save',t('收藏','Save')+' +'+weight)}
          ${button('skip',t('划走','Skip')+' −'+weight)}
          ${button('day',t('过一天','Next day'))}
          ${button('undo',t('撤回','Undo'))}
        </div>
        <span data-p="step"></span>
      </div>
      <p data-p="trace" class="ps-trace"></p>
      <section class="ps-decision" aria-labelledby="pilot-title">
        <h3 id="pilot-title">${t('先让谁试 B？','Who should try B first?')}</h3>
        <div class="ps-targets" role="group" aria-labelledby="pilot-title">
          ${option('pilot','weekend',t('偶尔看露营','Occasional'))}
          ${option('pilot','regular',t('平时常看','Frequent'))}
          ${option('pilot','both',t('两类分开试','Test both'))}
          ${option('pilot','hold',t('先保留 A','Keep A'))}
        </div>
        <p data-p="plan" role="status"></p>
      </section>
      <div class="ps-foot">
        <details><summary>${t('换一群人，代价一样吗？','What does the cap cost?')}</summary>
          <div class="ps-method">
            <div class="ps-verdict" data-p="test"></div>
            <p data-p="rule"></p><p data-p="method"></p><p data-p="next"></p>
          </div>
        </details>
        ${button('personal',t('用这套规则盲选 ↑','Blind-test these rules ↑'))}
        ${button('report',t('下载试验记录 ↓','Export trial ↓'))}
      </div>`;
    el('personal').onclick=()=>root.dispatchEvent(new Event('trial-tune'));
    el('boost').oninput = e => { params.boost=Number(e.target.value); paint(); };
    for(const key of ['keep','limit','history']) for(const b of root.querySelectorAll('[data-p-'+key+']')) {
      b.onclick = () => {
        const val = b.getAttribute('data-p-'+key);
        if (key === 'history') scenario=val;
        else params[key]=Number(val);
        paint();
      };
    }
    for (const name of ['save','skip','day']) el(name).onclick = () => {
      if (events.length === steps) return;
      events.push(name);
      paint();
      if (events.length === steps) el('undo').focus({preventScroll:true});
    };
    el('undo').onclick = () => {
      const removed = events.pop();
      paint();
      if (!events.length && removed) el(removed).focus({preventScroll:true});
    };
    el('reset').onclick = () => { resetTrial(); paint(); };
    for (const btn of root.querySelectorAll('[data-p-pilot]')) {
      btn.onclick = () => { target=btn.dataset.pPilot; expired=false; selectAudience(); };
    }
    el('report').onclick = () => {
      const link=document.createElement('a');
      const plan = target ? '\n## '+t('我的试验提案 · 尚未执行','Proposed test · not run')+'\n\n'+pilotNote(data,target,lang)+'\n':'';
      link.href=URL.createObjectURL(new Blob([data.receipt+plan],{type:'text/markdown;charset=utf-8'}));
      link.download='next-six-policy-'+lang+'.md';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    };
  }

  function film(key,line,changes) {
    const board=el('film'+key);
    const motion=document.documentElement.dataset.motion!=='reduce' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const map = new Map();
    for (const node of board.children) {
      map.set(node.dataset.post,{node, x:node.getBoundingClientRect().left});
      for(const effect of node.getAnimations()) effect.cancel();
    }
    const tiles=line.posts.map(post=>{
      const id=postId(post.id);
      const node = map.get(id)?.node || document.createElement('li');
      if (!node.dataset.post) {
        node.dataset.post=id;
        const image = new Image();
        image.src='art/'+id+'.webp';
        image.alt=t(...post.title);
        image.loading='lazy';
        const number=document.createElement('b');
        number.textContent=id;
        const topic=document.createElement('span');
        topic.textContent=t(...sample.topics[post.topic]);
        node.append(image,number,topic);
      }
      node.classList.toggle('ps-swap',changes.some(item=>item.id===post.id));
      return node;
    });
    board.replaceChildren(...tiles);
    if (motion && map.size) for(const node of tiles){
      const old=map.get(node.dataset.post);
      const dx=old ? old.x-node.getBoundingClientRect().left : 0;
      if(old && Math.abs(dx)<.5) continue;
      const from = old ? {transform:'translateX('+dx+'px)'} : {opacity:0,transform:'translateY(4px)'};
      node.animate([from,{opacity:1,transform:'none'}],{duration:230,easing:'cubic-bezier(.22,.7,.3,1)'});
    }
  }

  function selectAudience() {
    pressed('pilot',target);
    set('plan', expired ? t('条件已变，请重新选择要试的人群。','Inputs changed. Choose the audience again.') : pilotNote(data,target,lang));
  }
  function resetTrial() { params={...initial}; events=[]; scenario=source; target=''; expired=false; }

  function paint() {
    data=explain(scenario,params,events,lang);
    const next = JSON.stringify([params,events]);
    if (target && next !== fingerprint) { target=''; expired=true; }
    fingerprint = next;
    selectAudience();
    for (const row of data.rows) {
      const button=root.querySelector('[data-p-pilot="'+row.key+'"]');
      const stat=document.createElement('small');
      stat.textContent=t('题材 ','Topics ')+row.a.topics+' → '+row.b.topics+t(' · 限额代价 ',' · Cap cost ')+row.b.cost+t(' 分',' pts');
      button.replaceChildren(row.key==='regular' ? t('平时常看','Frequent') : t('偶尔看露营','Occasional'), stat);
    }
    const {current,rows}=data;
    pressed('keep',params.keep);pressed('limit',params.limit);pressed('history',scenario);
    el('boost').value=params.boost;
    set('boostValue','+'+params.boost);
    set('controlRule','A　'+data.controlRule);
    for(const key of ['A','B']) {
      const line=key==='A'?current.a:current.b;
      set('count'+key, data.count(line));
      film(key,line,key==='A'?current.drop:current.add);
    }
    set('change',data.change);
    set('cost',data.cost(current));
    set('trace','B　'+data.trace(current.b));
    set('step', events.length===steps ? t('已满，先撤回一步。','Undo a step to continue.') : events.length+' / '+steps);
    for (const key of ['save','skip','day']) el(key).disabled=events.length===steps;
    el('undo').disabled=!events.length;
    for (const key of ['rule','method']) set(key,data[key]);
    set('next',data.test);
    el('test').replaceChildren(...rows.map(r=>{
      const p=document.createElement('p');
      const title=document.createElement('strong');
      title.textContent=data.scene(r.key);
      const math=document.createElement('span');
      math.textContent=data.trade(r);
      p.append(title, t('题材 ','Topics ') + r.a.topics+' → '+r.b.topics+' · '+data.cost(r),math);
      return p;
    }));
  }
  return {snapshot:()=>({policy:{...params},events:[...events],scenario}),update(input) {
    const history = input.state.scenario;
    if (history!==source) scenario=source=history;
    if (input.reset) resetTrial();
    if (input.lang!==lang) {
      const wasOpen=root.querySelector('details')?.open;
      lang=input.lang;build();
      if (wasOpen) root.querySelector('details').open=true;
    }
    paint();
  }};
}
