import { sample } from './sample.mjs'
import { isConfirmed } from './rules.mjs'

export function getReplay(confirmedSnapshot) {
  if (!isConfirmed(confirmedSnapshot)) return null
  const { plan, landing } = confirmedSnapshot
  const matches = Object.entries(sample.releasePlan).every(([key, value]) => plan[key] === value)
  return matches && landing.id === sample.landing.id ? sample.record : null
}

function validArm(arm) {
  return Number.isSafeInteger(arm?.n) && arm.n > 0
    && Number.isSafeInteger(arm.buyers) && arm.buyers >= 0 && arm.buyers <= arm.n
}

// Both rates use everyone assigned, including people who never saw or clicked
// the ad. Standardize the comparison to the size of the treatment arm.
export function estimate(armT, armC, costFen, unitFen) {
  if (!validArm(armT) || !validArm(armC) || !Number.isSafeInteger(costFen) || costFen < 0
    || !Number.isSafeInteger(unitFen)) return { stat: 'invalid' }

  const buyRateA = armT.buyers / armT.n
  const buyRateB = armC.buyers / armC.n
  const observedExtraBuyers = (armT.buyers * armC.n - armC.buyers * armT.n) / armC.n
  const deltaPP = 100 * observedExtraBuyers / armT.n
  let stat = 'insufficient', approx95PP = null
  if ([armT, armC].every(({ buyers, n }) => buyers >= 10 && n - buyers >= 10)) {
    const radius = 100 * 1.96 * Math.sqrt(
      buyRateA * (1 - buyRateA) / armT.n + buyRateB * (1 - buyRateB) / armC.n
    )
    approx95PP = [deltaPP - radius, deltaPP + radius]
    stat = approx95PP[0] > 0 ? 'positive' : approx95PP[1] < 0 ? 'negative' : 'uncertain'
  }

  return {
    buyRateA, buyRateB, deltaPP, approx95PP, stat, observedExtraBuyers,
    netEstimateFen: observedExtraBuyers * unitFen - costFen,
    breakEvenBuyers: unitFen > 0 ? Math.ceil(costFen / unitFen) : null,
    strictPositiveBuyers: unitFen > 0 ? Math.floor(costFen / unitFen) + 1 : null,
  }
}
