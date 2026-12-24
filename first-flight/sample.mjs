// Fictional inputs shared by the interactive proof and the portfolio preview.
// Each string pair is [中文, English]. Only the recorded plan has an experiment.
const offer = {
  product: ['山风手帐套组', 'Hillside journal set'],
  priceFen: 5900,
  paidShare: 0.8,
}

function freezeData(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freezeData)
    Object.freeze(value)
  }
  return value
}

export const sample = freezeData({
  schemaVersion: 1,
  kind: 'synthetic',
  id: 'paper',
  store: ['页间纸品', 'Page & Paper'],
  ...offer,
  placement: 'vertical-9x16',
  sourceSize: [1080, 1920],
  rectUnit: 'source px x1,y1,x2,y2',
  safeRect: [64, 128, 1016, 1584],
  crops: {
    clipped: [92, 1630, 964, 1740],
    safe: [92, 1380, 964, 1490],
  },
  promises: {
    everyone: ['人人都享全店八折', '20% off for everyone'],
    scoped: ['全店八折', '20% off storewide'],
  },
  qualifier: ['仅限新客首单', 'First orders from new customers only'],
  landing: {
    ...offer,
    id: 'lp-v1',
    headline: ['新客首单，全店八折', '20% off storewide on your first order'],
    scope: 'new-first-order',
    available: true,
  },
  initial: { claim: 'everyone', crop: 'clipped', audience: 'all', budgetFen: 20000 },
  releasePlan: { claim: 'scoped', crop: 'safe', audience: 'new', budgetFen: 20000 },
  record: {
    key: 'trial-A',
    windowDays: 7,
    unit: 'unique assigned user',
    treatment: { n: 1000, buyers: 60 },
    control: { n: 1000, buyers: 52 },
    spendFen: 16000,
    marginPerExtraBuyerFen: 1500,
  },
})
