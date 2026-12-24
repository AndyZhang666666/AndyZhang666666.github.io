import { sample } from './sample.mjs'
import { preflight, isConfirmed, parseBudget } from './rules.mjs'
import { getReplay, estimate } from './experiment.mjs'
import { language, number, signed, money, interval, audience, votes, choices, risks } from './copy.mjs'

export function comparison(record, hypothesis = false) {
  if (!record) return null
  const { control, spendFen, marginPerExtraBuyerFen } = record
  const treatment = hypothesis ? { ...record.treatment, buyers: 100 } : record.treatment
  const stats = estimate(treatment, control, spendFen, marginPerExtraBuyerFen)
  return { treatment, control, stats }
}

// Keep user input in a single plain-text paragraph. Character references
// display the original punctuation without turning it into Markdown or links.
function plain(value) {
  return String(value ?? '').replace(/[\s\p{Cc}\p{Cf}]+/gu, ' ').trim()
    .replace(/[&<>\[\]()\\`*_#!|~:@]/g, ch => '&#' + ch.charCodeAt(0) + ';')
    .replace(/www\./gi, prefix => prefix.slice(0, -1) + '&#46;')
}

function proof(state, check, rawBudget, t) {
  const { plan, landing, acknowledged } = state
  const { blocked, warnings } = check
  const has = code => blocked.some(issue => issue.code === code)
  const labels = risks(t)
  const unknown = t('待核实', 'Unverified')
  const invalidBudget = parseBudget(rawBudget) === null && plain(rawBudget)
  const budget = has('BUDGET') ? (invalidBudget || t('未填写', 'Empty')) : money(plan.budgetFen)
  const terms = has('SOURCE') ? unknown : t(...landing.headline)
  const headline = Object.hasOwn(sample.promises, plan.claim) ? t(...sample.promises[plan.claim]) : unknown
  const price = money(sample.priceFen), offer = money(Math.round(sample.priceFen * sample.paidShare))
  const lines = [
    '## ' + t('广告校样', 'Ad proof'),
    '',
    '- ' + t(...sample.store) + ' · ' + t(...sample.product) + ' · 9∶16',
    '- ' + t('落地页', 'Landing page') + ' ' + (plain(landing?.id) || unknown) + ' · ' + terms,
    '- ' + t('必要条件', 'Required terms') + ' · ' + t(...sample.qualifier),
    '- ' + t('计划受众', 'Planned audience') + ' · ' + audience(plan, t),
    '- ' + t('预算上限', 'Budget cap') + ' · ' + budget,
  ]
  if (!has('SOURCE')) lines.push('- ' + t(
    '新客首单 ' + offer + '，老客 ' + price, 'New first order ' + offer + ' · Returning customer ' + price
  ))
  lines.push('', '## ' + t('原稿与当前成片', 'Original and current ad'), '',
    '- ' + t('主句', 'Headline') + ' · ' + t(...sample.promises.everyone) + ' → ' + headline,
    '- ' + t('资格条', 'Eligibility strip') + ' · ' + t('被遮挡', 'Obscured') + ' → '
      + (has('CROP') ? t('仍不可见', 'Still hidden') : t('已移入安全区', 'Inside the safe area'))
  )
  if (!blocked.length) lines.push('- ' + t('须修复项已全部处理', 'All blocking issues resolved'))
  for (const { code } of blocked) lines.push('- ' + t('须修复', 'Fix required') + ' · ' + labels[code])
  for (const { code } of warnings) {
    lines.push('- ' + t('提醒', 'Advisory') + ' · ' + labels[code] + ' '
      + (acknowledged ? t('已了解，保留混合受众。', 'Acknowledged. Keep both audiences.')
        : t('尚未确认。', 'Not acknowledged.')))
  }
  return lines
}

function ledger(record, hypothesis, t) {
  const { treatment, control, stats } = comparison(record, hypothesis)
  const { observedExtraBuyers: extra, breakEvenBuyers: threshold } = stats
  const contribution = money(record.marginPerExtraBuyerFen), spend = money(record.spendFen)
  const row = (label, arm, rate) =>
    '- ' + label + ' · ' + number(arm.buyers) + ' / ' + number(arm.n) + ' · ' + (rate * 100).toFixed(1) + '%'
  return [
    '## ' + (hypothesis ? t('独立假设，原回执不变', 'What if? Original receipt unchanged')
      : t('原始模拟回执', 'Original simulation receipt')),
    '',
    row(t('投放组', 'Treatment'), treatment, stats.buyRateA),
    row(t('对照组', 'Control'), control, stats.buyRateB),
    '- ' + t('下单率差', 'Order rate difference') + ' · ' + signed(stats.deltaPP, 1) + t(' 个百分点', ' pp'),
    '- ' + t('近似 95% 区间', 'Approximate 95% interval') + ' · ' + interval(stats, t),
    '- ' + (stats.stat === 'uncertain'
      ? t('区间跨零，还不能排除随机波动。', 'The interval includes zero. Random variation is still plausible.')
      : t('区间在零以上，仍需另行决定是否加预算。', 'The interval is above zero. Scaling still needs a separate decision.')),
    '- ' + t('估计额外买家', 'Estimated additional buyers') + ' · ' + signed(extra)
      + t(' 人，无法识别哪些人因广告下单。', '. Individual orders cannot be attributed to the ad.'),
    '- ' + t('实花', 'Simulated spend') + ' · ' + spend,
    '- ' + t('每位额外买家贡献', 'Contribution per extra buyer') + ' · ' + contribution
      + t('（已扣优惠与可变成本，未扣广告费）', ' after discounts and variable costs, before ad spend'),
    '- ' + t('扣费后净贡献估计', 'Estimated net contribution') + ' · '
      + number(extra) + ' × ' + contribution + ' − ' + spend + ' = ' + money(stats.netEstimateFen, true),
    '- ' + t('估计每位额外买家的广告费', 'Estimated cost per incremental buyer') + ' · ' + money(record.spendFen / extra),
    '- ' + t('回本至少需要多 ' + threshold + ' 人下单。', 'At least ' + threshold + ' additional buyers are needed to break even.'),
  ]
}

function selection(labels, key) {
  return typeof key === 'string' && Object.hasOwn(labels, key) && labels[key]
}

export function receipt(state, decision = {}, lang = 'zh') {
  const t = language(lang)
  const { confirmed, revision, plan, landing, acknowledged } = state
  const check = preflight(plan, landing)
  const current = isConfirmed(confirmed) && confirmed.revision === revision
    && confirmed.plan === plan && confirmed.landing === landing && confirmed.acknowledged === acknowledged
    && check.readyForReview && (!check.warnings.length || acknowledged)
  const record = current && getReplay(confirmed)
  const vote = record && selection(votes(t), decision.vote)
  const choice = vote && selection(choices(t), decision.choice)
  const note = typeof decision.note === 'string' && plain(decision.note)
  const decided = choice && note
  const title = !current ? t('修改检查单', 'Checklist')
    : !record ? t('模拟确认单', 'Simulation confirmation')
    : decided ? t('模拟决定单', 'Decision record') : t('模拟回执', 'Simulation receipt')
  const lines = [
    '# ' + t('首投之前', 'Before You Boost') + ' · ' + title,
    '',
    t('修订 ', 'Revision ') + revision + ' · ' + (current ? t('已确认模拟', 'Simulation confirmed') : t('未确认模拟', 'Simulation pending')),
    '',
    t('虚构样例，仅在本地模拟。未接入广告账户，未投放，未扣费。',
      'Synthetic data. Local simulation only. No account connection, live ads or charges.'),
    '',
    ...proof(state, check, decision.rawBudget, t),
  ]
  if (current && !record) lines.push('', t('没有这版方案的对照结果。', 'No control results for this plan.'))
  if (record) {
    const { key, windowDays, treatment } = record
    lines.push('', t('模拟记录 ', 'Simulation ') + key + ' · ' + windowDays + t(' 天', ' days'))
    if (!vote) {
      lines.push('', t('投放组下单人数', 'Treatment buyers') + ' · ' + treatment.buyers + ' / ' + number(treatment.n),
        '', t('尚未揭开对照组。', 'Control group still hidden.'))
    } else {
      lines.push('', t('最初判断', 'First response') + ' · ' + vote, '',
        t('新客随机分组，按全部分组用户计算，每人最多计一次。假设两组同期观察、口径相同且互不干扰。',
          'Randomly assigned new customers. Each person counts once, including non-clickers in the denominator. Same window and definitions, assuming no crossover.'),
        '', ...ledger(record, false, t))
      if (decision.hypothesis === true) lines.push('', ...ledger(record, true, t))
    }
  }
  if (decided) {
    lines.push('', '## ' + t('我的决定', 'My decision') + ' · ' + choice, '',
      t('理由或下一次验证条件', 'Reason or next test condition') + ' · ' + note)
    if (decision.choice === 'expand') lines.push('',
      t('保留不同意见。原回执证据尚不足以支持扩大，记录建议不会产生支出。',
        'Dissent recorded. The original evidence is insufficient to support scaling. Recording this does not spend money.'))
  }
  return lines.join('\n') + '\n'
}
