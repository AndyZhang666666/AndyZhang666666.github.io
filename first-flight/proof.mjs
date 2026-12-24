import { sample } from './sample.mjs'
import { geometryFor } from './rules.mjs'
import { escape, icon, money, risks, audience } from './copy.mjs'

export function poster(plan, t, {original=false, focus='', moving=false}={}) {
  const { rect:[x,y,x2,y2], safeRect:[sx,sy,ex,ey],overlayY } = geometryFor(plan)
  const clipped = y2 > overlayY
  const show = original || !clipped
  const claim = t(...sample.promises[plan.claim])
  const mark = focus === 'PROMISE' && plan.claim === 'everyone'
  const strip = t(...sample.qualifier)
  const offset = moving ? sample.crops[clipped?'safe':'clipped'][1] - y : 0
  return `<svg class="poster" role="img" aria-label="${claim} · ${show?strip:t('优惠条件被挡住','Offer terms obscured')}" viewBox="0 0 ${sample.sourceSize.join(' ')}" xmlns="http://www.w3.org/2000/svg">
    <rect width="1080" height="1920" fill="#123d32"/>
    <path d="M0 0H1080V420H0Z" fill="#fbf2da"/>
    <image href="art/hillside.jpg" x="0" y="405" width="1080" height="1120" preserveAspectRatio="xMidYMid slice"/>
    <g fill="#153f31" text-anchor="middle">
      <g transform="translate(${t(380,298)} 97)">
        <circle fill="#b38b44" cy="-19" cx="41" r="14"/>
        <path d="M0 22 32-7 59 22M44 6 62-7 94 22M0 30H95" fill="none" stroke="#153f31" stroke-width="5"/>
      </g>
      <text font-size="${t(46,53)}" letter-spacing="${t(10,3)}" font-weight="600" x="610" y="116">${escape(t(...sample.store))}</text>
      <text class="claim" font-size="${t(106,94)}" x="540" y="264">${claim}</text>
      ${mark?`<path d="${t('M110 292q190 -15 414 -3','M387 293q258 -17 548 -3')}" stroke="#bf4931" stroke-width="11" stroke-linecap="round" fill="none"/>`:''}
      <text font-size="47" letter-spacing="${t(13,3)}" x="540" y="363">—　${t(...sample.product)}　—</text>
    </g>
    <g transform="translate(${x} ${y})">
      <g class="${moving?'moving':''}" style="--shift:${offset}px">
        <rect width="${x2-x}" height="${y2-y}" rx="8" fill="#fff5dc"/>
        <text x="${(x2-x)/2}" y="${t(78,72)}" font-weight="650" text-anchor="middle" font-size="${t(62,44)}" fill="#143e31">${strip}</text>
      </g>
    </g>
    ${original?'':`<g transform="translate(0 ${overlayY})">
      <rect width="1080" height="${sample.sourceSize[1]-overlayY}" fill="#12221e"/>
      <circle cx="112" cy="133" r="54" fill="#f7edcf"/>
      <path d="m75 148 26-29 24 29m-11-11 12-15 23 26" stroke="#294c3c" stroke-width="5" fill="none"/>
      <text x="198" y="150" font-weight="600" fill="white" font-size="49">${escape(t(...sample.store))}</text>
      <rect x="635" y="66" width="383" height="136" rx="68" fill="#f7e4ac"/>
      <text x="826" y="151" text-anchor="middle" fill="#122b23" font-weight="650" font-size="50">${t('进店看看','Shop now')}　↗</text>
      <text x="540" y="281" text-anchor="middle" font-size="41" fill="#c2cfca">${t('平台底部操作栏','Platform controls')}</text>
    </g>`}
    ${focus === 'CROP' || original?`<g fill="none" stroke-width="7" stroke-dasharray="20 12">
      <rect x="${sx}" y="${sy}" width="${ex-sx}" height="${ey-sy}" stroke="#fff" opacity=".82"/>
      <path d="M0 ${ey}h1080" stroke="#ffc674"/>
      ${clipped?`<rect x="${x}" y="${y}" width="${x2-x}" height="${y2-y}" stroke="#ff9166"/>`:''}
    </g>`:''}
  </svg>`
}

export function button(action,label,cls='',extra='') {
  return `<button type="button" data-act="${action}" class="${cls}" ${extra}>${label}</button>`
}
export function tabs(label,values,current,cls=''){
  return `<div class="tabs ${cls}" role="group" aria-label="${label}">${Object.entries(values).map(([key,value])=>
    button(key,value,'',`aria-pressed="${key===current}"`)).join('')}</div>`
}

export function mat(plan,t,view) {
  const {original} = view
  const zoom = t('放大校样','Enlarge proof')
  return `<section class="mat" aria-label="${t('广告校样','Ad proof')}">
    <div class="bar">
      ${tabs(t('广告视图','Ad view'),{final:t('成片','Final'),original:t('看原稿','Original')},original?'original':'final')}
      <span class="size">9:16　1080 × 1920</span>
      ${button('zoom',icon('zoom',20),'square',`aria-label="${zoom}"`)}
    </div>
    <div class="mount">
      ${button('zoom',poster(plan,t,view),'print',`aria-label="${zoom} · ${t(...sample.promises[plan.claim])} · ${original||plan.crop==='safe'?t(...sample.qualifier):t('条件被挡住','Terms obscured')}"`)}
    </div>
  </section>`
}

const payable = (landing,fresh) => money(Math.round(landing.priceFen*(fresh?landing.paidShare:1)))

function store(state,t,view) {
  const {landing} = state
  const fresh = view.person === 'fresh'
  const price = payable(landing,fresh)
  return `<section class="landing" aria-label="${t('落地页','Landing page')}">
    <div class="bar">
      <h2>${icon('shop',20)}${t('落地页','Landing page')}</h2>
      <div class="who"><span>${t('预览身份','Preview as')}</span>${tabs(t('预览身份','Preview as'),{returning:t('老客','Returning'),fresh:t('新客','New')},view.person)}</div>
    </div>
    ${landing.available?`<div class="item">
      <img src="art/hillside.jpg" alt="${t(...sample.product)}" width="96" height="96">
      <div>
        <b>${t(...landing.product)}</b>
        <p><mark class="${view.focus==='PROMISE'?'highlight':''}">${t(...landing.headline)}</mark></p>
        <div class="price">${t(fresh?'新客实付':'老客实付',fresh?'New customer pays':'Returning customer pays')} <strong>${price}</strong> ${fresh?`<s>${money(landing.priceFen)}</s>`:''}</div>
      </div>
    </div>`:`<p class="error">${t('落地页已失效，无法核实商品、价格和优惠范围。','Page expired. Product, price and eligibility cannot be verified.')}</p>`}
  </section>`
}

function issue(code,plan,focus,t,original) {
  const promise = code==='PROMISE'
  const open = focus === code
  const fixed = promise?plan.claim==='scoped':plan.crop==='safe'
  const label = fixed?t('已处理','Fixed'):t('须修复','Fix')
  const description = fixed
    ? (promise?t('已去掉「人人都享」','Removed “for everyone”'):t('新客条件已移入安全区','Terms now inside the safe area'))
    : risks(t)[code]
  const action = promise?t('改写','Edit'):original?t('看成片','Final'):t('看原稿','Original')
  return button(code,`<span class="flag">${fixed?icon('check',15):'!'} ${label}</span>
    <span>${description}</span>${fixed?`<span class="undo">${promise?t('撤销','Undo'):t('恢复原位置','Restore position')}</span>`:`<span class="inspect">${action}</span>`}`,
    'issue'+(open?' current':'')+(fixed?' fixed':''),open&&!fixed?'aria-current="true"':'')
}

export function editor(state,t,view,checks) {
  const {plan,acknowledged} = state
  const {blocked,warnings} = checks
  const {focus,rawBudget} = view
  const needs = code => blocked.some(item=>item.code===code)
  const mixed = !!warnings.length
  const pending = mixed&&!acknowledged
  const count = t(`${blocked.length} 处须修复 · ${warnings.length} 项提醒`,`${blocked.length} to fix · ${warnings.length} advisory`)
  const active = needs('SOURCE')?'SOURCE':needs(focus)?focus:blocked[0]?.code
  const topic = active || (pending?'MIXED':'ready')
  const preview = topic==='PROMISE'&&view.diff
  const full = payable(state.landing,false)
  const reduced = payable(state.landing,true)
  const headline = {
    PROMISE:view.person==='fresh'
      ? t(`新客付 ${reduced}，老客仍付 ${full}`,`New customers pay ${reduced}. Others pay ${full}.`)
      : t(`人人八折？老客实付 ${full}`,`20% off for everyone? Returning customers pay ${full}.`),
    CROP:t('画面上的新客条件去哪了？','Where did the first-order terms go?'),
    SOURCE:t('先核对店里的活动规则','Check the store offer first'),
    BUDGET:t('预算上限需要更正','Check the spending cap'),
    MIXED:t('广告修好了，准备投给谁？','Ad fixed. Who should see it?'),
    ready:t('校样通过，可以审阅了','Proof checked. Ready to review.')
  }[topic]
  const [action,cta] = {
    PROMISE:preview?['apply',t('采用「全店八折」','Use “20% off storewide”')]:['diff',t('先改这句承诺','Edit the promise')],
    CROP:['move',t('移到安全区','Move into safe area')],
    SOURCE:['restore',t('恢复示例规则','Restore sample offer')],
    BUDGET:['fix-budget',t('修改预算上限','Edit spending cap')],
    MIXED:['target',t('只面向新客','Target new customers only')],
    ready:['review',t('审阅模拟申请单','Review simulation')]
  }[topic]
  const explanation = {
    CROP: view.original
      ? t('原稿有「仅限新客首单」，成片里会被底栏遮住。','The terms in the original fall behind the controls in the finished ad.')
      : t('点「看原稿」，对照底栏遮住的首单条件。','Compare with the original to see the hidden terms.'),
    PROMISE: plan.audience==='new'?t('只投新客，广告里「人人」的承诺依然不成立。','Targeting new customers still leaves a false promise in the headline.'):null,
    BUDGET:risks(t).BUDGET,
    ready:mixed?t('已了解老客曝光可能浪费预算。','You accepted possible wasted impressions.'):t('新客能看到首单条件。确认前还可以修改预算。','New customers can see the terms. You can still edit the cap.')
  }[topic]
  const early = view.compact && ['PROMISE','CROP','SOURCE'].includes(topic)
  const actions = `
      <div class="actions">
        ${button(action,icon(({PROMISE:'edit',CROP:'crop'})[topic]||'next')+cta,'primary')}
        ${button('export',t('暂缓，带走修改单',view.compact?'Save checklist':'Pause & export checklist'),'text')}
      </div>`
  return `<div class="board proof">
    ${mat(plan,t,view)}
    ${store(state,t,view)}
    <section class="inspection" aria-labelledby="finding">
      <div class="bar"><h2>${t('投前检查','Preflight')}</h2><span class="count" data-state="${blocked.length?'fix':mixed?'warning':'ok'}">${count}</span></div>
      <h1 id="finding" tabindex="-1">${headline}</h1>
      ${explanation?`<p class="hint">${explanation}</p>`:''}
      ${preview?`<div class="diff"><del>${t(...sample.promises.everyone)}</del> ${icon('next')} <b>${t(...sample.promises.scoped)}</b>
        ${button('cancel',t('取消','Cancel'))}<p>${t('保留「仅限新客首单」，位置不变。','Keep the first-order terms in their current position.')}</p></div>`:''}
      ${preview||needs('SOURCE')?'':`<div class="issues">${issue('PROMISE',plan,focus,t,view.original)}${issue('CROP',plan,focus,t,view.original)}</div>`}
      ${early?actions:''}
      <div class="plan">
        <div><span>${t('准备投给谁','Target audience')}</span>
          ${tabs(t('准备投给谁','Target audience'),{all:t('所有人','Everyone'),new:t('只面向新客','New only')},plan.audience)}
        </div>
        <label for="budget">${t('预算上限','Spending cap')}
          <span class="budget">¥<input id="budget" inputmode="numeric" autocomplete="off" type="text" value="${escape(rawBudget)}" aria-invalid="${needs('BUDGET')}" aria-describedby="range"></span>
        </label>
      </div>
      <small id="range" class="${needs('BUDGET')?'error':'sr'}">${risks(t).BUDGET}</small>
      ${mixed?`<div class="advice">${icon('info',16)}<div><b>${t('提醒','Note')}</b>　${risks(t).MIXED}
        ${!blocked.length?`<label><input type="checkbox" id="ack" ${acknowledged?'checked':''}>${t('我已了解，仍投给所有人','I understand. Keep everyone.')}</label>`:''}</div></div>`:''}
      ${early?"":actions}
    </section>
  </div>`
}

export function summary(state,t) {
  const {plan,landing} = state
  return `<dl class="summary">${[
    [t('商品','Product'),t(...landing.product)],
    [t('活动规则','Offer'),t(...landing.headline)],
    [t('落地页版本','Page version'),landing.id],
    [t('投放范围','Audience'),audience(plan,t)],
    [t('预算上限','Spending cap'),money(plan.budgetFen)],
    [t('已处理','Fixed'),t('去掉人人承诺，资格条移入安全区','Scoped headline and visible terms')],
    [t('剩余提醒','Advisory'),plan.audience==='all'?t('已知老客曝光可能浪费预算','Accepted possible wasted impressions'):t('无','None')]
  ].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
}
