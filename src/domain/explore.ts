import { type Area, MIN_SALES, neighborhoods } from '../data/boston'
import { monthlyFactor, principalCents } from './mortgage'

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

export type Result = Area & { estimate: ReturnType<typeof estimate> }

export function explore(rateBps: number, budgetCents: number) {
  const factor = monthlyFactor(rateBps)
  const results: Result[] = neighborhoods.map((area) => ({
    ...area,
    estimate: estimate(area, factor, budgetCents),
  }))
  const eligible = results.filter((row) => row.estimate !== null)
  const within = eligible.filter((row) => row.estimate && row.estimate.gap <= 0)
  return { results, total: eligible.length, fitting: within.length }
}

export function describeSales(count: number) {
  return count === 1 ? '1 sale' : `${count} sales`
}
