import test from 'node:test'
import assert from 'node:assert/strict'
import { comparison, receipt } from '../receipt.mjs'
import { sample } from '../sample.mjs'
import { acknowledge, confirm, revise, review, start } from '../rules.mjs'

const reviewed = review(start(sample.releasePlan))
const current = confirm(reviewed)
const decision = { vote: 'hold', hypothesis: true, choice: 'expand', note: '再观察一周' }

test('only a checklist is available before consent, even after review', () => {
  const draft = receipt(start(), decision)
  assert.match(draft, /^# 首投之前 · 修改检查单/)
  assert.match(draft, /须修复 · 主句/)
  assert.match(draft, /须修复 · 底部/)
  assert.match(draft, /提醒 · .*尚未确认/)
  for (const text of [draft, receipt(reviewed, decision)]) {
    assert.doesNotMatch(text, /模拟决定单|模拟回执|已确认模拟|trial-A|¥160|独立假设|再观察一周/)
  }
  const unavailable = receipt(start(sample.releasePlan, null), decision, 'en')
  assert.match(unavailable, /Fix required · Product, price or terms unverified/)
  assert.doesNotMatch(unavailable, /¥47.20|lp-v1/)
})

test('a previous confirmation cannot be attached to a new revision or a different draft', () => {
  const edited = revise(current, { budgetFen: 10000 })
  const reverted = revise(edited, { budgetFen: 20000 })
  for (const state of [
    edited, reverted, { ...reverted, confirmed: current.confirmed },
    { ...current, revision: 2 }, { ...start(sample.releasePlan), confirmed: current.confirmed },
    JSON.parse(JSON.stringify(current)),
  ]) {
    const text = receipt(state, decision)
    assert.match(text, /^# 首投之前 · 修改检查单/)
    assert.doesNotMatch(text, /trial-A|独立假设|再观察一周|¥160/)
  }
  const invalid = revise(current, { budgetFen: null })
  for (const input of ['', '1.2', 'bad']) {
    const text = receipt(invalid, { rawBudget: input })
    assert.ok(text.includes('预算上限 · ' + (input || '未填写')))
    assert.match(text, /须修复 · 请输入 1 至 1,000 元的整数/)
    assert.doesNotMatch(text, /¥200/)
  }
})

test('other caps, landing revisions and acknowledged mixed audiences get confirmation only', () => {
  const mixed = confirm(review(acknowledge(start({ ...sample.releasePlan, audience: 'all' }), true)))
  const cheaper = confirm(review(revise(current, { budgetFen: 5000 })))
  const next = confirm(review(revise(current, {}, { ...sample.landing, id: 'lp-v2' })))
  assert.match(receipt(mixed), /已了解，保留混合受众/)
  assert.match(receipt(cheaper), /预算上限 · ¥50/)
  assert.match(receipt(next), /lp-v2/)
  for (const state of [mixed, cheaper, next]) {
    const text = receipt(state, decision)
    assert.match(text, /^# 首投之前 · 模拟确认单/)
    assert.match(text, /没有这版方案的对照结果/)
    assert.doesNotMatch(text, /trial-A|60 \/|52 \/|实花|独立假设|再观察一周/)
    assert.match(receipt(state, decision, 'en'), /No control results for this plan/)
  }
})

test('treatment stays blind until a valid first response or explicit skip', () => {
  for (const vote of [null, '', 'constructor', 'other', ['raise']]) {
    const text = receipt(current, { ...decision, vote })
    assert.match(text, /^# 首投之前 · 模拟回执/)
    assert.match(text, /投放组下单人数 · 60 \/ 1,000/)
    assert.doesNotMatch(text, /52|区间|¥160|独立假设|建议扩大|再观察一周/)
  }
  const skip = receipt(current, { vote: 'skip' }, 'en')
  assert.match(skip, /First response · Skip to control/)
  assert.match(skip, /Control · 52 \/ 1,000 · 5.2%/)
  assert.doesNotMatch(skip, /What if|Decision record/)
})

test('comparison and export keep the hypothesis separate and reversible', () => {
  assert.equal(comparison(null), null)
  const original = comparison(sample.record)
  const alternative = comparison(sample.record, true)
  assert.equal(alternative.treatment.buyers, 100)
  assert.equal(alternative.control.buyers, 52)
  assert.equal(alternative.stats.observedExtraBuyers, 48)
  assert.equal(alternative.stats.netEstimateFen, 56000)
  assert.equal(original.treatment.buyers, 60)
  assert.equal(original.stats.netEstimateFen, -4000)
  const base = receipt(current, { ...decision, hypothesis: false })
  const text = receipt(current, decision)
  assert.match(text, /^# 首投之前 · 模拟决定单/)
  const [real, assumed] = text.split('## 独立假设，原回执不变')
  for (const fragment of [
    '山风手帐套组', '仅限新客首单', 'lp-v1', '只面向新客', '¥200', '¥47.20', '¥59',
    '人人都享全店八折 → 全店八折', '被遮挡 → 已移入安全区', 'trial-A · 7 天', '先不加',
    '60 / 1,000 · 6.0%', '52 / 1,000 · 5.2%', '+0.8 个百分点', '−1.22 至 +2.82',
    '8 × ¥15 − ¥160 = −¥40', '回本至少需要多 11 人', '¥20',
  ]) assert.ok(real.includes(fragment), fragment)
  assert.doesNotMatch(real, /100 \/ 1,000|¥560/)
  for (const fragment of ['100 / 1,000', '+2.49 至 +7.11', '+¥560', '建议扩大', '再观察一周', '证据尚不足']) {
    assert.ok(assumed.includes(fragment), fragment)
  }
  assert.doesNotMatch(base, /独立假设|100 \/ 1,000|¥560/)
  assert.equal(receipt(current, { ...decision, hypothesis: false }), base)
})

test('both a choice and a substantive note are required for a decision record', () => {
  for (const patch of [{ choice: null }, { choice: 'other' }, { note: null }, { note: ' \n\t ' }]) {
    const text = receipt(current, { ...decision, ...patch }, 'en')
    assert.match(text, /^# Before You Boost · Simulation receipt/)
    assert.doesNotMatch(text, /My decision|Dissent|再观察一周/)
  }
  const text = receipt(current, { vote: 'raise', choice: 'test', note: 'Check another week.' }, 'en')
  assert.match(text, /^# Before You Boost · Decision record/)
  assert.match(text, /First response · Increase it/)
  assert.match(text, /My decision · Test again/)
  assert.match(text, /Reason or next test condition · Check another week\./)
  assert.doesNotMatch(text, /Dissent|[\u4e00-\u9fff]/)
})

test('notes, raw budget and landing identifiers remain inert Markdown text', () => {
  const injection = 'ok\n# Heading\n<img src=x> [open](javascript:alert(1)) https://site.invalid www.site.invalid &lt;'
  const text = receipt(current, { ...decision, note: injection })
  const invalid = revise(current, { budgetFen: null })
  const budget = receipt(invalid, { rawBudget: injection })
  const version = receipt(revise(current, {}, { ...sample.landing, id: injection }))
  for (const markdown of [text, budget, version]) {
    assert.match(markdown, /ok &#35; Heading/)
    assert.doesNotMatch(markdown, /<img|\[open\]|javascript:|https:|www\.|&lt;|\n# Heading/)
  }
})
