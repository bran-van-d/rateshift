export const MAX_RATE_BPS = 1200
export const TERM_MONTHS = 360

export function principalCents(priceCents: number, downBps: number) {
  return Math.round((priceCents * (10_000 - downBps)) / 10_000)
}

// Convert annual basis points to a monthly fraction. log1p and expm1
// avoid subtracting nearly equal numbers at very low interest rates.
export function monthlyFactor(annualBps: number) {
  if (annualBps === 0) return 1 / TERM_MONTHS
  const r = annualBps / 120_000
  return r / -Math.expm1(-TERM_MONTHS * Math.log1p(r))
}

export function paymentCents(principal: number, annualBps: number) {
  return Math.round(principal * monthlyFactor(annualBps))
}

// Payments are monotonic. Search whole basis points using the same
// cent-rounded comparison shown in the UI, including the exact budget.
export function highestFittingRate(principal: number, budgetCents: number) {
  if (paymentCents(principal, 0) > budgetCents) return null
  let low = 0
  let high = MAX_RATE_BPS
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if (paymentCents(principal, mid) <= budgetCents) low = mid
    else high = mid - 1
  }
  return low
}
