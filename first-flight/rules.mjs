import { sample } from './sample.mjs'

const choices = {
  claim: Object.keys(sample.promises),
  crop: Object.keys(sample.crops),
  audience: ['all', 'new'],
}

export function readEntry(search) {
  const params = new URLSearchParams(search)
  const oneOf = (key, values) => {
    const entries = params.getAll(key)
    return entries.length === 1 && values.includes(entries[0]) ? entries[0] : null
  }
  const plan = { ...sample.initial }
  const valid = oneOf('v', [String(sample.schemaVersion)]) && oneOf('sample', [sample.id])
    && Object.entries(choices).every(([key, values]) => !params.has(key) || oneOf(key, values))
  if (valid) {
    for (const key of Object.keys(choices)) if (params.has(key)) plan[key] = params.get(key)
  }
  return {
    plan,
    lang: oneOf('lang', ['zh', 'en']),
    palette: oneOf('palette', ['frost', 'copper', 'mist', 'indigo']),
  }
}

// Keep the raw text in the input, including invalid entries. Never reuse an old cap.
export function parseBudget(raw) {
  if (typeof raw === 'string' && /^[0-9]+$/.test(raw.trim())) raw = Number(raw)
  return Number.isInteger(raw) && raw >= 1 && raw <= 1000 ? raw * 100 : null
}

export function geometryFor(plan) {
  return {
    rect: sample.crops[plan.crop],
    safeRect: sample.safeRect,
    overlayY: sample.safeRect[3],
    qualifier: sample.qualifier,
    visible: true,
    occluded: false,
  }
}

function sameList(actual, expected) {
  return Array.isArray(actual) && actual.length === expected.length
    && expected.every((item, i) => actual[i] === item)
}

function readable({ rect, safeRect, overlayY, qualifier, visible, occluded }) {
  if (!visible || occluded || !sameList(qualifier, sample.qualifier)) return false
  if (!Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite)) return false
  if (!sameList(safeRect, sample.safeRect) || !Number.isFinite(overlayY)) return false
  const [left, top, right, bottom] = rect
  const [x1, y1, x2, y2] = safeRect
  return left >= x1 && top >= y1 && left < right && top < bottom
    && right <= x2 && bottom <= y2 && bottom <= overlayY
}

// Only this product and its known offer are modeled. A new version can be
// reviewed with the same terms, but must never inherit the old experiment.
function sourceErrors(plan, landing) {
  const fields = []
  if (!choices.audience.includes(plan.audience)) fields.push('audience')
  if (landing?.available !== true || landing.expired) fields.push('available')
  if (typeof landing?.id !== 'string' || !landing.id.trim()) fields.push('id')
  for (const key of ['product', 'headline', 'priceFen', 'paidShare', 'scope']) {
    const expected = sample.landing[key]
    const matches = value => Array.isArray(expected) ? sameList(value, expected) : value === expected
    if (!matches(landing?.[key]) || (Object.hasOwn(plan, key) && !matches(plan[key]))) fields.push(key)
  }
  return fields
}

export function preflight(plan, landing = sample.landing, geometry = geometryFor(plan)) {
  const blocked = [], warnings = []
  const block = (code, fields, evidence, action) =>
    blocked.push({ code, severity: 'block', fields, evidence, action })
  const missing = sourceErrors(plan, landing)
  if (missing.length) block('SOURCE', missing, { version: landing?.id }, 'restore')
  if (plan.claim !== 'scoped') {
    block('PROMISE', ['claim', 'scope'], {
      headline: sample.promises[plan.claim], condition: landing?.headline,
    }, 'scope')
  }
  const box = { ...geometryFor(plan), ...geometry }
  if (!geometry || !choices.crop.includes(plan.crop) || !readable(box)) {
    block('CROP', ['crop', 'qualifier'], box, 'move')
  }
  if (!Number.isInteger(plan.budgetFen) || plan.budgetFen % 100 !== 0
    || plan.budgetFen < 100 || plan.budgetFen > 100000) {
    block('BUDGET', ['budgetFen'], { value: plan.budgetFen, min: 100, max: 100000 }, 'budget')
  }
  if (plan.audience === 'all' && landing?.scope === sample.landing.scope) {
    warnings.push({
      code: 'MIXED', severity: 'warning', fields: ['audience', 'scope'],
      evidence: { audience: plan.audience, condition: landing.headline }, action: 'audience',
    })
  }
  return { blocked, warnings, readyForReview: !blocked.length }
}

// State owns its inputs. Freezing a caller's editable objects would be a side effect.
function immutable(input) {
  if (Array.isArray(input)) return Object.freeze(input.map(immutable))
  if (!input || typeof input !== 'object') return input
  return Object.freeze(Object.fromEntries(
    Object.entries(input).map(([key, value]) => [key, immutable(value)])
  ))
}

function same(a, b) {
  if (Object.is(a, b)) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  return Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length
    && Object.keys(a).every(key => Object.hasOwn(b, key) && same(a[key], b[key]))
}

function draft(revision, plan, landing) {
  return Object.freeze({
    revision, plan: immutable(plan), landing: immutable(landing),
    acknowledged: false, snapshot: null, confirmed: null,
  })
}

export function start(plan = sample.initial, landing = sample.landing) {
  return draft(1, plan, landing)
}

export function revise(state, patch, landing = state.landing) {
  const plan = { ...state.plan, ...patch }
  if (same(state.plan, plan) && same(state.landing, landing)) return state
  return draft(state.revision + 1, plan, landing)
}

export function acknowledge(state, value) {
  const { warnings } = preflight(state.plan, state.landing)
  if (!warnings.length || typeof value !== 'boolean' || state.acknowledged === value) return state
  return Object.freeze({ ...state, acknowledged: value, snapshot: null, confirmed: null })
}

function eligible(state) {
  const { readyForReview, warnings } = preflight(state.plan, state.landing)
  return readyForReview && (!warnings.length || state.acknowledged === true)
}

export function review(state) {
  if (state.snapshot || !eligible(state)) return state
  const { revision, plan, landing, acknowledged } = state
  const snapshot = Object.freeze({ revision, plan, landing, acknowledged })
  return Object.freeze({ ...state, snapshot })
}

// An in-memory marker distinguishes explicit consent from a draft or a URL.
const consent = Symbol('confirmed')
export const isConfirmed = snapshot => snapshot?.[consent] === true

export function confirm(state) {
  const { snapshot } = state
  if (!snapshot || state.confirmed || !eligible(state)
    || snapshot.revision !== state.revision || snapshot.acknowledged !== state.acknowledged
    || snapshot.plan !== state.plan || snapshot.landing !== state.landing) return state
  const confirmed = Object.freeze(Object.defineProperty({ ...snapshot }, consent, { value: true }))
  return Object.freeze({ ...state, confirmed })
}
