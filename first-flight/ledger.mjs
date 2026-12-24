import { sample } from './sample.mjs'
import { getReplay } from './experiment.mjs'
import { comparison } from './receipt.mjs'
import { escape, icon, money, number, signed, interval, choices, votes } from './copy.mjs'
import { button, tabs, poster, summary } from './proof.mjs'

export function application(state,t,received=false) {
  const {plan,landing} = state
  const standard = plan.audience==='new' && plan.budgetFen===sample.releasePlan.budgetFen && landing.id===sample.landing.id
  return `<article class="board application">
    <div class="mat"><div class="mount">${button('zoom',poster(plan,t),'print',`aria-label="${t('放大成片','Enlarge final ad')}"`)}</div></div>
    <div class="paper">
      <small>${t('修订','Revision')} ${state.revision}　/　${t('本地模拟','Local simulation')}</small>
      <h1>${received?t('已确认模拟','Simulation confirmed'):t('模拟申请单','Simulation request')}</h1>
      ${summary(state,t)}
      ${standard?'':`<p class="advice">${t('没有这版方案的对照结果。只有新客、¥200 上限和 lp-v1 的组合有历史样例。','No control data for this plan. The recorded example uses new customers, a ¥200 cap and lp-v1.')}</p>`}
      <p class="hint">${t('只在本机模拟，不连接广告账户、不发布广告、不扣费。','Local simulation only. No ad account, publishing or charges.')}</p>
      <div class="actions">
        ${received?button('standard',t('比较标准配置','Compare recorded plan'),'primary'):button('confirm',standard?t('确认模拟，查看回执','Confirm simulation & view receipt'):t('确认模拟，查看确认单','Confirm & view summary'),'primary')}
        ${button('export',received?t('下载确认单','Export confirmation'):t('暂缓，带走修改单','Pause & export checklist'),'text')}
      </div>
      ${button('edit',icon('back')+t('返回编辑','Back to proof'),'text')}
    </div>
  </article>`
}

function question(record,t) {
  const {treatment:{buyers,n},windowDays} = record
  return `<article class="board question">
    <div class="mat">
      <div class="ticket">
        <div class="stub">${t('投放组','Treatment')} <span>${windowDays} ${t('天','days')}</span></div>
        <strong>${buyers}</strong>
        <p>${t(`${number(n)} 位新客中的下单人数`,`Buyers among ${number(n)} assigned customers`)}</p>
        <div class="tear">${t('对照组','Control')} <b>${icon('lock')} ${t('待揭晓','Hidden')}</b></div>
      </div>
    </div>
    <div class="paper">
      <small>${t('第一判断 · 模拟回执','First impression · Simulation receipt')}</small>
      <h1>${t(`投放组有 ${buyers} 人下单，你会直接加预算吗？`,`${buyers} buyers in the ad group. Would you increase the budget now?`)}</h1>
      <p>${t('先记下你的直觉，再看没投广告的那一组。','Record your first thought, then see how the group without ads did.')}</p>
      <div class="vote">${Object.entries(votes(t)).map(([k,v])=>button(k,v,k==='skip'?'text':'outline')).join('')}</div>
    </div>
  </article>`
}

function range(stats,t,n) {
  if (!stats.approx95PP) return `<p>${interval(stats,t)}</p>`
  const [a,b]=stats.approx95PP
  const threshold = 100*stats.breakEvenBuyers/n
  const min=Math.min(-1,Math.floor(a)), max=Math.ceil(Math.max(b,threshold))+0.5
  const pos=x=>(x-min)*100/(max-min)
  return `<div class="range">
    <div class="bar"><b>${t('下单率差的近似 95% 区间','Approx. 95% interval for the lift')}</b>
      <span>${interval(stats,t)}</span></div>
    <div class="axis" aria-hidden="true">
      <span style="left:${pos(0)}%">0</span>
      <i style="left:${pos(a)}%;width:${pos(b)-pos(a)}%"></i>
      <em style="left:${pos(stats.deltaPP)}%"></em>
      <span class="threshold" style="left:${pos(threshold)}%">${t('回本','Break-even')} +${number(threshold)}</span>
    </div>
  </div>`
}

function book(record,comparison,t,assumed) {
  const {treatment,control,stats:s}=comparison
  const {windowDays,spendFen,marginPerExtraBuyerFen:unit}=record
  const extra=s.observedExtraBuyers
  const line=(title,value,cls='')=>`<div class="line ${cls}"><dt>${title}</dt><dd>${value}</dd></div>`
  return `<section class="ticket">
    <div class="stub">${assumed?t('假设对照 · 未发生','What-if · Not observed'):t('模拟回执 · 订单对账','Simulation receipt')}<span>${record.key} / ${windowDays} ${t('天','days')}</span></div>
    <div class="ledger-item"><img src="art/hillside.jpg" width="52" height="52" alt=""><div><b>${t(...sample.product)}</b><p>${t('新客首单 · 预先随机分组','New customers · Random assignment')}</p></div></div>
    <table>
      <thead><tr><th>${t('分组','Arm')}</th><th>${t('下单人数 / 分组人数','Buyers / assigned')}</th><th>${t('下单率','Rate')}</th></tr></thead>
      <tbody>${[treatment,control].map((arm,i)=>`<tr><th>${i?t('对照组','Control'):t('投放组','Ads')}</th><td><b>${arm.buyers}</b> / ${number(arm.n)}</td><td>${((i?s.buyRateB:s.buyRateA)*100).toFixed(1)}%</td></tr>`).join('')}</tbody>
    </table>
    <dl>
      ${line(t('下单率差','Rate difference'),signed(s.deltaPP,1)+t(' 个百分点',' pp'))}
      ${line(t('估计额外买家','Estimated extra buyers'),signed(extra)+t(' 人',''),'extra')}
      ${line(t('增量贡献','Added contribution')+` (${extra} × ${money(unit)})`,money(extra*unit,true))}
      ${line(t('实际模拟花费','Simulated spend'),money(-spendFen))}
      ${line(t('扣费后净贡献估计','Estimated net'),money(s.netEstimateFen,true),'total '+(s.netEstimateFen<0?'loss':'gain'))}
    </dl>
    <small>${t('预算上限','Spending cap')} ${money(sample.releasePlan.budgetFen)}　·　${t('每位额外买家成本','Cost per extra buyer')} ${money(spendFen/extra)}</small>
  </section>`
}

function decision(d,t) {
  return `<div class="decision">
    <h1>${t('写下我的决定','My decision')}</h1>
    <p>${t('可以不同意建议。这里仅记录决定，不会花钱。','You can disagree. This only records a decision and spends nothing.')}</p>
    ${tabs(t('我的决定','My decision'),choices(t),d.choice,'choices')}
    ${d.choice==='expand'?`<p class="advice">${t('保留你的扩大建议。原回执的证据仍不足，假设也不能替代新实验。','Your choice to scale is recorded. The original evidence is inconclusive. A hypothetical change needs a new test.')}</p>`:''}
    <label for="note">${t('理由或下一次验证条件','Reason or next test')}</label>
    <textarea id="note" rows="4" maxlength="500" placeholder="${t('例如，再跑一轮，比较实际花费和新增贡献。','For example, repeat the test and compare extra margin with actual spend.')}">${escape(d.note)}</textarea>
    <small id="note-hint">${t('选一项并写下理由后，就能带走决定单。','Choose an option and add a reason to export your decision.')}</small>
    <div class="actions">${button('finish',icon('save')+t('带走决定单','Export decision'),'primary',d.choice&&d.note.trim()?'':'disabled')}${button('ledger',t('返回对账','Back to results'),'text')}</div>
    <a class="external" target="_blank" rel="noopener" href="/growth-experiment-lab/#read">${t('去增长实验台核对下一轮对照设计','Plan the next control in Growth Experiment Lab (Chinese)')} ${icon('arrow',15)}</a>
  </div>`
}

export function results(state,d,t,deciding) {
  const record = getReplay(state.confirmed)
  if (!record) return application(state,t,true)
  if (!d.vote) return question(record,t)
  const c = comparison(record,d.hypothesis)
  const {stats:s,treatment,control} = c
  if (s.stat==='invalid') return `<p role="alert">${t('分组数据无效，无法读数。','Invalid groups. Results unavailable.')}</p>`
  const unit = money(record.marginPerExtraBuyerFen)
  const explanation = d.hypothesis
    ?t(`假设有 ${treatment.buyers} 人下单，估计多了 ${s.observedExtraBuyers} 人。区间在零以上，扣费后为正。`,`With ${treatment.buyers} hypothetical buyers, the estimate rises to ${s.observedExtraBuyers} extra buyers. The interval is above zero and the net estimate is positive.`)
    :t(`投放组有 ${treatment.buyers} 人下单。和对照组相比，估计只多了 ${s.observedExtraBuyers} 人，还不能排除随机波动。`,`${treatment.buyers} people bought in the ad group. Compared with the control, that’s an estimated ${s.observedExtraBuyers} extra buyers. Chance could still explain the difference.`)
  return `<article class="board results">
    <div class="mat">${book(record,c,t,d.hypothesis)}</div>
    <div class="paper">
      <small>${t('你的第一判断','First impression')}　·　${votes(t)[d.vote]}</small>
      ${deciding?decision(d,t):`
        <h1>${d.hypothesis?t('假设有变化，先验证再扩大','A better scenario still needs a test'):t('有订单，先别急着加预算','Orders alone don’t justify more spend')}</h1>
        <p>${explanation} ${t(`按这笔花费，至少要多 ${s.breakEvenBuyers} 人才回本。`,`It takes at least ${s.breakEvenBuyers} extra buyers to cover this spend.`)}</p>
        ${range(s,t,treatment.n)}
        <details><summary>${t('这笔账怎么算','How the numbers work')}</summary>
          <p>${t(`同期随机分配新客，观察 ${record.windowDays} 天。假设两组互不干扰，没点广告的也留在原组，每人只计一次。对照组有 ${control.buyers} 人自然下单，因此不能把投放组的订单都算新增。`,`New customers were randomly assigned for ${record.windowDays} days, with no assumed crossover. Count each person once, including non-clickers in their assigned group. The ${control.buyers} control buyers show that some orders would happen anyway.`)}</p>
          <p>${t('两组下单率分别为 p 和 q，分组人数为 n 和 m。额外买家估计为 n × (p − q)。','For rates p and q with group sizes n and m, estimated extra buyers equal n × (p − q).')}</p>
          <p>95% ≈ (p − q) ± 1.96 × √[p(1−p)/n + q(1−q)/m]。 ${t('乘 100 换算为百分点。跨零说明方向不确定，仍可能有效。','Multiply by 100 for percentage points. When the interval crosses zero, the direction remains uncertain.')}</p>
          <p>${t(`每位额外买家的 ${unit} 贡献已扣优惠和可变成本。回本人数取实花 ÷ ${unit} 向上取整，严格盈利需 ${s.strictPositiveBuyers} 人。`,`Each extra buyer contributes ${unit} after discounts and variable costs. Round spend ÷ ${unit} up for break-even. Profit needs ${s.strictPositiveBuyers} extra buyers.`)}</p>
        </details>
        ${button('hypothesis',`<span>${d.hypothesis?t(`撤掉假设，回到 ${record.treatment.buyers} 人回执`,`Remove what-if and restore ${record.treatment.buyers} buyers`):t('如果投放组有 100 人下单呢？','What if 100 people bought in the ad group?')}</span><span class="switch"></span>`,'whatif',`aria-pressed="${d.hypothesis}"`)}
        <div class="actions">${button('decide',icon('edit')+t('写下我的决定','Record my decision'),'primary')}</div>`}
    </div>
  </article>`
}
