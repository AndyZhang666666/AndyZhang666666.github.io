import test from 'node:test'
import assert from 'node:assert/strict'
import { sample } from '../sample.mjs'
import {
  readEntry, parseBudget, preflight, geometryFor, start, revise, acknowledge, review, confirm,
} from '../rules.mjs'
import { estimate, getReplay } from '../experiment.mjs'

const initial = { claim: 'everyone', crop: 'clipped', audience: 'all', budgetFen: 20000 }
const standard = { claim: 'scoped', crop: 'safe', audience: 'new', budgetFen: 20000 }
const mixed = { ...standard, audience: 'all' }
const standardLink = '?v=1&sample=paper&claim=scoped&crop=safe&audience=new'
const codes = findings => findings.map(issue => issue.code)
const signed = (plan, landing) => confirm(review(start(plan, landing)))

test('entry can carry sample edits and preferences, never money or decisions', () => {
  const entry = readEntry(standardLink + '&budget=5&budgetFen=100&lang=en&palette=indigo'
    + '&acknowledged=true&confirmed=1&decision=expand&revision=31&step=results')
  assert.deepEqual(entry, { plan: standard, lang: 'en', palette: 'indigo' })
  assert.deepEqual(start(entry.plan), {
    plan: standard, landing: sample.landing, revision: 1,
    snapshot: null, confirmed: null, acknowledged: false,
  })
  assert.deepEqual(readEntry('?v=1&sample=paper&claim=scoped').plan, { ...initial, claim: 'scoped' })
  assert.deepEqual(readEntry('?v=1&sample=paper&claim=scoped&crop=clipped&audience=all').plan,
    { ...initial, claim: 'scoped' })
  assert.deepEqual(readEntry('?palette=violet&lang=en&lang=en'), {
    plan: initial, lang: null, palette: null,
  })
  for (const palette of ['frost', 'copper', 'mist', 'indigo']) {
    assert.equal(readEntry('?palette=' + palette).palette, palette)
  }
})

test('unknown, ambiguous or unversioned business inputs reset the entire plan', () => {
  for (const search of [
    '', '?claim=scoped&crop=safe', '?v=1&claim=scoped', '?sample=paper&crop=safe',
    standardLink.replace('v=1', 'v=2'), standardLink.replace('sample=paper', 'sample=other'),
    standardLink.replace('scoped', 'constructor'), standardLink.replace('crop=safe', 'crop='),
    standardLink.replace('audience=new', 'audience=admin'), standardLink + '&v=1',
    standardLink + '&sample=paper', standardLink + '&%63laim=everyone',
    standardLink + '&crop=safe', standardLink + '&audience=all',
  ]) assert.deepEqual(readEntry(search + '&lang=zh').plan, initial, search)
})

test('neither role previews nor audience targeting can fix a misleading creative', () => {
  assert.deepEqual(sample.initial, initial)
  assert.deepEqual(sample.releasePlan, standard)
  for (const [patch, blocks, warnings] of [
    [{}, ['PROMISE', 'CROP'], ['MIXED']],
    [{ claim: 'scoped' }, ['CROP'], ['MIXED']],
    [{ crop: 'safe' }, ['PROMISE'], ['MIXED']],
    [{ audience: 'new' }, ['PROMISE', 'CROP'], []],
    [{ crop: 'safe', audience: 'new' }, ['PROMISE'], []],
    [{ claim: 'scoped', audience: 'new' }, ['CROP'], []],
    [mixed, [], ['MIXED']],
    [standard, [], []],
  ]) {
    for (const preview of ['new', 'returning']) {
      const check = preflight({ ...initial, ...patch, preview })
      assert.deepEqual(codes(check.blocked), blocks)
      assert.deepEqual(codes(check.warnings), warnings)
      assert.equal(check.readyForReview, !blocks.length)
      for (const finding of [...check.blocked, ...check.warnings]) {
        assert.ok(finding.fields.length && finding.action && finding.evidence)
        assert.equal(finding.severity, finding.code === 'MIXED' ? 'warning' : 'block')
      }
    }
  }
})

test('the rendered strip must be present, unobscured and wholly inside the inclusive safe area', () => {
  const safe = geometryFor(standard)
  assert.deepEqual(safe.rect, [92, 1380, 964, 1490])
  assert.deepEqual(geometryFor(initial).rect, [92, 1630, 964, 1740])
  assert.deepEqual(safe.safeRect, [64, 128, 1016, 1584])
  assert.equal(safe.overlayY, 1584)
  const check = geometry => codes(preflight(standard, sample.landing, geometry).blocked)
  assert.deepEqual(check({ rect: [64, 128, 1016, 1584] }), [])
  assert.deepEqual(check({ overlayY: 1490 }), [])
  for (const rect of [
    [63, 128, 1016, 1584], [64, 127, 1016, 1584], [64, 128, 1017, 1584],
    [64, 128, 1016, 1585], [92, 1380, 92, 1490], [92, 1380, NaN, 1490], null, [],
  ]) assert.deepEqual(check({ rect }), ['CROP'])
  for (const geometry of [
    null, { qualifier: null }, { qualifier: ['仅限新客首单', ''] }, { visible: false },
    { occluded: true }, { overlayY: 1489 }, { safeRect: null },
  ]) assert.deepEqual(check(geometry), ['CROP'])
})

test('missing source, expired source and mismatched offer fields each prevent confirmation', () => {
  for (const landing of [null, {}, { ...sample.landing, expired: true }]) {
    assert.deepEqual(codes(preflight(standard, landing).blocked), ['SOURCE'])
    assert.equal(signed(standard, landing).confirmed, null)
  }
  for (const [field, bad] of Object.entries({
    product: ['Other', 'Other'], priceFen: 6000, paidShare: 1, scope: 'all',
    id: '', available: false, headline: ['人人八折', 'All customers'],
  })) {
    for (const value of [bad, undefined]) {
      const landing = { ...sample.landing, [field]: value }
      const [issue] = preflight(standard, landing).blocked
      assert.equal(issue.code, 'SOURCE')
      assert.deepEqual(issue.fields, [field])
      assert.equal(signed(standard, landing).confirmed, null)
    }
  }
})

test('whole yuan only, bounded independently at parsing and preflight', () => {
  for (const raw of ['', '  ', '0', '-1', '1001', '1.00', '0x10', '1e2', 'abc', null, false, NaN, 1.2]) {
    assert.equal(parseBudget(raw), null)
  }
  for (const raw of ['1', '200', '1000', 1000]) assert.equal(parseBudget(raw), Number(raw) * 100)
  for (const budgetFen of [null, undefined, '100', 0, 99, 123, 100001, Infinity, NaN]) {
    const plan = { ...standard, budgetFen }
    assert.deepEqual(codes(preflight(plan).blocked), ['BUDGET'])
    assert.equal(signed(plan).confirmed, null)
  }
  for (const budgetFen of [100, 100000]) {
    const { confirmed } = signed({ ...standard, budgetFen })
    assert.ok(confirmed)
    assert.equal(getReplay(confirmed), null)
  }
})

test('mixed audience requires acknowledgement, offers a confirmation only, and resets on edit', () => {
  const original = start(mixed)
  assert.equal(review(original).snapshot, null)
  const accepted = acknowledge(original, true)
  assert.equal(acknowledge(accepted, true), accepted)
  const submitted = confirm(review(accepted))
  assert.ok(submitted.confirmed)
  assert.equal(getReplay(submitted.confirmed), null)
  assert.equal(acknowledge(submitted, false).confirmed, null)
  const changed = revise(submitted, { budgetFen: 400 })
  assert.equal(changed.acknowledged, false)
  assert.equal(changed.snapshot, null)
  assert.equal(review(changed).snapshot, null)
  assert.equal(confirm(review(acknowledge(start(initial), true))).confirmed, null)
})

test('confirmation is explicit, frozen, current and idempotent', () => {
  const editable = { ...standard }
  const landing = structuredClone(sample.landing)
  const draft = start(editable, landing)
  const checked = review(draft)
  assert.equal(review(checked), checked)
  assert.equal(confirm(draft), draft)
  assert.equal(getReplay(checked.snapshot), null)
  editable.budgetFen = 12300
  landing.product[0] = 'changed'
  assert.equal(checked.snapshot.plan.budgetFen, 20000)
  assert.equal(checked.snapshot.landing.product[0], '山风手帐套组')
  assert.throws(() => { checked.snapshot.landing.product[0] = 'changed' }, TypeError)
  for (const patch of [
    { revision: 0 }, { plan: initial }, { landing: null }, { acknowledged: true },
    { plan: { ...standard, budgetFen: 300 } }, { landing: { ...sample.landing, id: 'lp-v2' } },
  ]) assert.equal(confirm({ ...checked, ...patch }).confirmed, null)
  const submitted = confirm(checked)
  assert.equal(confirm(submitted), submitted)
  assert.equal(revise(submitted, { budgetFen: 20000 }, sample.landing), submitted)
  assert.equal(getReplay(submitted.confirmed), sample.record)
  assert.equal(getReplay(JSON.parse(JSON.stringify(submitted.confirmed))), null)
  assert.equal(start(submitted.plan).confirmed, null)
})

test('reverting any effective change still requires review and new consent', () => {
  const submitted = signed(standard)
  for (const [patch, landing] of [
    [{ budgetFen: null }], [{ budgetFen: 30000 }], [{ claim: 'everyone' }],
    [{ crop: 'clipped' }], [{ audience: 'all' }], [{}, null],
    [{}, { ...sample.landing, id: 'lp-v2' }], [{}, { ...sample.landing, priceFen: 6000 }],
    [{}, { ...sample.landing, product: null }], [{}, { ...sample.landing, scope: null }],
  ]) {
    const changed = revise(submitted, patch, landing)
    assert.equal(changed.revision, 2)
    assert.equal(changed.confirmed, null)
    assert.equal(changed.snapshot, null)
    const reverted = revise(changed, standard, sample.landing)
    assert.equal(reverted.revision, 3)
    assert.equal(confirm(reverted).confirmed, null)
    assert.equal(getReplay(confirm(review(reverted)).confirmed), sample.record)
  }
  const other = signed(standard, { ...sample.landing, id: 'lp-v2' })
  assert.ok(other.confirmed)
  assert.equal(getReplay(other.confirmed), null)
})

const arm = (buyers, n = 1000) => ({ n, buyers })
const run = (t, c = 52) => estimate(arm(t), arm(c), 16000, 1500)
test('recorded spend, counterfactual, swapped and equal arms use independent cash and interval checks', () => {
  const { treatment, control, spendFen, marginPerExtraBuyerFen } = getReplay(signed(standard).confirmed)
  const result = estimate(treatment, control, spendFen, marginPerExtraBuyerFen)
  assert.equal(result.buyRateA, 0.06)
  assert.equal(result.buyRateB, 0.052)
  assert.equal(result.breakEvenBuyers, 11)
  assert.equal(result.strictPositiveBuyers, 11)
  for (const [out, delta, buyers, net, bounds, stat] of [
    [result, 0.8, 8, -4000, [-1.22, 2.82], 'uncertain'],
    [run(100), 4.8, 48, 56000, [2.49, 7.11], 'positive'],
    [run(52, 60), -0.8, -8, -28000, [-2.82, 1.22], 'uncertain'],
    [run(52), 0, 0, -16000, [-1.95, 1.95], 'uncertain'],
    [run(52, 100), -4.8, -48, -88000, [-7.11, -2.49], 'negative'],
  ]) {
    assert.equal(out.deltaPP, delta)
    assert.equal(out.observedExtraBuyers, buyers)
    assert.equal(out.netEstimateFen, net)
    assert.equal(out.stat, stat)
    assert.deepEqual(out.approx95PP.map(x => Number(x.toFixed(2))), bounds)
  }
  assert.equal(sample.record.treatment.buyers, 60)
})

test('unequal groups, unrounded direction and operating thresholds', () => {
  const out = estimate(arm(60), arm(104, 2000), 15000, 1500)
  assert.equal(out.observedExtraBuyers, 8)
  assert.equal(out.breakEvenBuyers, 10)
  assert.equal(out.strictPositiveBuyers, 11)
  const narrow = estimate(arm(74, 5000), arm(52, 5000), 99999, 1)
  assert.equal(narrow.stat, 'positive')
  assert.equal(narrow.approx95PP[0].toFixed(2), '0.00')
  assert.ok(narrow.netEstimateFen < 0)
  for (const margin of [0, -100]) {
    const result = estimate(arm(60), arm(52), 16000, margin)
    assert.equal(result.breakEvenBuyers, null)
    assert.equal(result.strictPositiveBuyers, null)
  }
})

test('sparse data retain descriptive estimates only, invalid data retain no numbers', () => {
  for (const result of [run(2), run(60, 9), run(991), run(60, 1000), estimate(arm(1, 2), arm(0, 1), 1, 1)]) {
    assert.equal(result.stat, 'insufficient')
    assert.equal(result.approx95PP, null)
    assert.ok(Number.isFinite(result.deltaPP))
  }
  assert.equal(estimate(arm(10, 20), arm(10, 20), 0, 1).stat, 'uncertain')
  for (const bad of [null, arm(0, 0), arm(2, 1), arm(-1), arm(1.5), arm(1, 2.1), arm('1'), arm(NaN)]) {
    assert.deepEqual(estimate(bad, arm(52), 1, 2), { stat: 'invalid' })
    assert.deepEqual(estimate(arm(60), bad, 1, 2), { stat: 'invalid' })
  }
  for (const [cost, unit] of [[-1, 1], [1.1, 1], [0, 0.5], [0, null], [Infinity, 1]]) {
    assert.deepEqual(estimate(arm(60), arm(52), cost, unit), { stat: 'invalid' })
  }
})
