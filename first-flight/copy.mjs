export const language = lang => (zh, en) => lang === 'en' ? en : zh
export const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const number = n => Number(n.toFixed(2)).toLocaleString('en-US')
export const signed = (n, digits = 0) => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n).toFixed(digits)
export const money = (fen, sign = false) => (fen < 0 ? '−' : sign && fen > 0 ? '+' : '') +
  '¥' + (Math.abs(fen) / 100).toLocaleString('en-US', {minimumFractionDigits: fen % 100 ? 2 : 0, maximumFractionDigits:2})
export const interval = (stats,t) => stats.approx95PP
  ? stats.approx95PP.map(v => signed(v, 2)).join(t(' 至 ', ' to ')) + t(' 个百分点',' pp')
  : t('样本稀疏，暂不显示近似区间','Sparse sample. No approximate interval.')
export const audience = (plan,t) => plan.audience === 'new' ? t('只面向新客','New customers only') : t('所有人','Everyone')
export const votes = t => ({
  raise:t('会加预算','Increase it'), hold:t('先不加','Hold off'), skip:t('直接看对照组','Skip to control')
})
export const choices = t => ({
  test:t('继续小试','Test again'), pause:t('暂缓','Pause'), expand:t('建议扩大','Scale up')
})
export const risks = t => ({
  PROMISE:t('主句把优惠给了所有人','The headline includes everyone'),
  CROP:t('底部操作栏挡住了新客条件','The bottom bar hides the terms'),
  SOURCE:t('无法核实商品、价格或优惠条件','Product, price or terms unverified'),
  BUDGET:t('请输入 1 至 1,000 元的整数','Enter a whole amount from ¥1 to ¥1,000'),
  MIXED:t('老客看得到广告，却不能享受优惠，可能浪费预算。','Returning customers may see an offer they cannot use. This can waste budget.')
})
export const icon = (key,size=18) => {
  const paths = {
    back:'M20 12H4m7-7-7 7 7 7', next:'M4 12h16m-7-7 7 7-7 7', right:'m9 5 7 7-7 7',
    zoom:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
    edit:'m4 15-1 6 6-1L21 8l-5-5L4 15Zm9-9 5 5M4 15l5 5',
    close:'m6 6 12 12M18 6 6 18',check:'m4 13 5 5L20 6',
    crop:'M6 3v15h15M3 6h15v15',save:'M4 16v5h16v-5M12 3v13m-5-5 5 5 5-5',
    undo:'M3 10h12a6 6 0 0 1 0 12M3 10l6-6M3 10l6 6',
    shop:'M4 10v11h16V10M3 10l2-7h14l2 7a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0m6 11v-5h6v5',
    info:'M12 8h.01M12 12v4M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    arrow:'M6 18 18 6M6 6h12v12',down:'m6 9 6 6 6-6',
    palette:'M22 12a10 10 0 1 0-10 10c3 0 3-2 2-4s0-3 2-3h3a3 3 0 0 0 3-3ZM7 9h.1M12 6h.1M17 9h.1M6 14h.1'
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`
}
