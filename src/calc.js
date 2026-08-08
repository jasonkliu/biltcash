// Pure pricing logic for the two Bilt Rewards Card options.
// All dollar amounts are per Billing Cycle (one month).

export const MIN_FLOOR = 250        // Housing-only: min Bilt Points floor per cycle
export const BILT_CASH_RATE = 0.04  // Flexible: 4% back in Bilt Cash on Everyday Spend
export const CASH_PER_100_PTS = 3   // Flexible: $3 of Bilt Cash unlocks 100 Bilt Points
export const POINTS_PER_CASH = 100 / CASH_PER_100_PTS // ~33.33 pts per $1 Bilt Cash
export const BREAKEVEN_CENTS = (CASH_PER_100_PTS / 100) * 100 // 3¢/pt to redeem for housing

// Everyday Spend Ratio tiers for the Housing-only Option.
// ratio = Everyday Spend / Bilt Housing Payment (as a fraction).
export const HOUSING_TIERS = [
  { min: 1.0,  mult: 1.25, label: '100% or greater' },
  { min: 0.75, mult: 1.0,  label: '75% – <100%' },
  { min: 0.5,  mult: 0.75, label: '50% – <75%' },
  { min: 0.25, mult: 0.5,  label: '25% – <50%' },
  { min: 0,    mult: 0,    label: 'Under 25%' },
]

export function housingTier(ratio) {
  return HOUSING_TIERS.find((t) => ratio >= t.min) || HOUSING_TIERS[HOUSING_TIERS.length - 1]
}

// Housing-only Option: variable 0X–1.25X multiplier on the housing payment,
// with a 250-point floor when a housing payment is made. No Bilt Cash earned.
export function housingOnly(rent, spend) {
  const ratio = rent > 0 ? spend / rent : 0
  const tier = housingTier(ratio)
  const earned = tier.mult * rent
  const floorApplied = earned < MIN_FLOOR // rent paid -> at least the floor
  const points = Math.max(earned, MIN_FLOOR)
  return { ratio, tier, mult: tier.mult, earnedPoints: earned, points, floorApplied }
}

// Flexible Bilt Cash Option: 4% Bilt Cash on Everyday Spend. Optionally redeem
// Bilt Cash to unlock Bilt Points on housing at $3 -> 100 pts, capped at 1 pt / $1
// of the payment. Leftover Bilt Cash keeps its dollar value.
// Redeeming is only worthwhile if a point is worth >= the 3¢ break-even.
export function flexibleBiltCash(rent, spend, pointValueCents) {
  const cash = BILT_CASH_RATE * spend
  const cashToMax = rent * (CASH_PER_100_PTS / 100) // $ needed to hit the 1pt/$1 cap
  const redeemWorthwhile = pointValueCents >= BREAKEVEN_CENTS

  let cashRedeemed = 0
  let housingPoints = 0
  if (redeemWorthwhile) {
    cashRedeemed = Math.min(cash, cashToMax)
    housingPoints = Math.min(cashRedeemed * POINTS_PER_CASH, rent)
  }
  const leftoverCash = cash - cashRedeemed
  const maxedOut = redeemWorthwhile && cash >= cashToMax
  return { cash, cashToMax, cashRedeemed, housingPoints, leftoverCash, redeemWorthwhile, maxedOut }
}

// Convert each option to a single dollar value using an assumed point value (¢).
export function compare(rent, spend, pointValueCents) {
  const v = pointValueCents / 100
  const ho = housingOnly(rent, spend)
  const fx = flexibleBiltCash(rent, spend, pointValueCents)

  const housingValue = ho.points * v
  const flexValue = fx.housingPoints * v + fx.leftoverCash

  return {
    housing: { ...ho, value: housingValue },
    flex: { ...fx, value: flexValue },
    winner: flexValue === housingValue ? 'tie' : flexValue > housingValue ? 'flex' : 'housing',
    delta: Math.abs(flexValue - housingValue),
  }
}
