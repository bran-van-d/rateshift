import { type Area, MIN_SALES, neighborhoods } from '../data/boston'
import { highestFittingRate, monthlyFactor, principalCents } from './mortgage'

export const DOWN_BPS = 2000
export const colors = {
  teal: '#47bd9b',
  mint: '#99dfb5',
  apricot: '#ffbc78',
  coral: '#f27f69',
  sparse: '#c9d1cc',
}

export function budgetBand(
  payment: number,
  budget: number,
): Exclude<keyof typeof colors, 'sparse'> {
  if (payment <= budget * 0.75) return 'teal'
  if (payment <= budget) return 'mint'
  if (payment <= budget * 1.25) return 'apricot'
  return 'coral'
}

export function estimate(area: Area, factor: number, budgetCents: number) {
  if (area.sales < MIN_SALES || area.medianCents === null) return null
  const loan = principalCents(area.medianCents, DOWN_BPS)
  const payment = Math.round(loan * factor)
  return {
    price: area.medianCents,
    loan,
    payment,
    gap: payment - budgetCents,
    band: budgetBand(payment, budgetCents),
  }
}

export type Result = Area & {
  estimate: ReturnType<typeof estimate>
  pinnedPayment: number | null
  shift: 'entered' | 'left' | null
  limit: number | null
}

export const comparisonColors = {
  entered: '#41c59c',
  left: '#d36b54',
  within: '#b2e1c3',
  over: '#f7ad88',
  sparse: '#c6cfcc',
}

export function resultColor(row: Result) {
  if (!row.estimate) return comparisonColors.sparse
  if (row.shift) return comparisonColors[row.shift]
  return row.estimate.gap <= 0 ? comparisonColors.within : comparisonColors.over
}

// Only the budget affects a fixed loan's limit. Keep one entry per distinct loan
// so moving either rate slider doesn't repeat the binary searches.
const limits = new Map<number, { budgetCents: number; limit: number | null }>()

function rateLimit(loan: number, budgetCents: number) {
  const cached = limits.get(loan)
  if (cached?.budgetCents === budgetCents) return cached.limit
  const limit = highestFittingRate(loan, budgetCents)
  limits.set(loan, { budgetCents, limit })
  return limit
}

export function explore(rateBps: number, budgetCents: number, pinnedBps = rateBps) {
  const factor = monthlyFactor(rateBps)
  const pinnedFactor = monthlyFactor(pinnedBps)
  let total = 0
  let fitting = 0
  let pinnedFitting = 0
  const results = neighborhoods.map<Result>((area) => {
    const current = estimate(area, factor, budgetCents)
    if (!current) {
      return { ...area, estimate: null, pinnedPayment: null, shift: null, limit: null }
    }
    const pinnedPayment = Math.round(current.loan * pinnedFactor)
    const fits = current.gap <= 0
    const wasFitting = pinnedPayment <= budgetCents
    total++
    if (fits) fitting++
    if (wasFitting) pinnedFitting++
    return {
      ...area,
      estimate: current,
      pinnedPayment,
      shift: fits === wasFitting ? null : fits ? 'entered' : 'left',
      limit: rateLimit(current.loan, budgetCents),
    }
  })
  const direction = rateBps < pinnedBps ? -1 : 1
  const changed = results
    .filter((row): row is Result & { limit: number } => row.shift !== null && row.limit !== null)
    .sort((a, b) => direction * (a.limit - b.limit))
  return { results, total, fitting, pinnedFitting, changed }
}

export function describeSales(count: number) {
  return count === 1 ? '1 sale' : `${count} sales`
}
