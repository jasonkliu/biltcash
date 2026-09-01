// Pure pricing logic for the two Bilt Rewards Card options.
// All dollar amounts are per Billing Cycle (one month). Both options are
// compared in Bilt Points: Bilt Cash is not redeemable for real cash, so under
// the Flexible option it is assumed to be redeemed toward housing points.

export const MIN_FLOOR = 250        // Housing-only: min Bilt Points floor per cycle
export const BILT_CASH_RATE = 0.04  // Flexible: 4% back in Bilt Cash on Everyday Spend
export const CASH_PER_100_PTS = 3   // Flexible: $3 of Bilt Cash unlocks 100 Bilt Points
export const POINTS_PER_CASH = 100 / CASH_PER_100_PTS // ~33.33 pts per $1 Bilt Cash

// Annual-fee card model. Earnings are 3× through the first $25,000 in annual
// eligible spend, then 2× thereafter. Hotel credit is deliberately supplied by
// the user: its face value and usable value are not necessarily the same.
export const PREMIUM_ANNUAL_FEE = 495
export const HOTEL_CREDIT_MAX = 400
export const THREE_X_SPEND_CAP = 25000
export const AUTHORIZED_USER_ANNUAL_FEE = 95
export const AUTHORIZED_USER_3X_SPEND_CAP = 25000

export function annualCard(spend, hotelCredit = HOTEL_CREDIT_MAX, authorizedUsers = 0) {
  const users = Math.min(5, Math.max(0, authorizedUsers))
  const threeXSpendCap = THREE_X_SPEND_CAP + users * AUTHORIZED_USER_3X_SPEND_CAP
  const spendAt3x = Math.min(Math.max(spend, 0), threeXSpendCap)
  const spendAt2x = Math.max(spend - threeXSpendCap, 0)
  const points = spendAt3x * 3 + spendAt2x * 2
  const authorizedUserFees = users * AUTHORIZED_USER_ANNUAL_FEE
  const effectiveFee = PREMIUM_ANNUAL_FEE + authorizedUserFees - hotelCredit
  const feePerPoint = points > 0 ? effectiveFee / points : null
  const breakEvenCpp = points > 0 ? (effectiveFee / points) * 100 : null
  return {
    spendAt3x, spendAt2x, points, hotelCredit, authorizedUsers: users,
    authorizedUserFees, threeXSpendCap, effectiveFee, feePerPoint, breakEvenCpp,
  }
}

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

// Flexible Bilt Cash Option: 4% Bilt Cash on Everyday Spend, redeemed toward
// housing points at $3 -> 100 pts, capped at 1 pt / $1 of the payment. Bilt Cash
// beyond the cap is excess (it carries over to future cycles rather than adding
// housing points this cycle).
export function flexibleBiltCash(rent, spend) {
  const cash = BILT_CASH_RATE * spend
  const cashToMax = rent * (CASH_PER_100_PTS / 100) // $ needed to hit the 1pt/$1 cap
  const cashRedeemed = Math.min(cash, cashToMax)
  const points = Math.min(cashRedeemed * POINTS_PER_CASH, rent)
  const excessCash = cash - cashRedeemed
  const maxedOut = cash >= cashToMax
  return { cash, cashToMax, cashRedeemed, points, excessCash, maxedOut }
}

// Compare the two options head-to-head in Bilt Points.
export function compare(rent, spend) {
  const housing = housingOnly(rent, spend)
  const flex = flexibleBiltCash(rent, spend)
  return {
    housing,
    flex,
    winner: flex.points === housing.points ? 'tie' : flex.points > housing.points ? 'flex' : 'housing',
    delta: Math.abs(flex.points - housing.points),
  }
}
