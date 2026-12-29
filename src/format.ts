import { budgetBand, type Result } from './domain/explore'

export const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
export const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const percent = (bps: number) => (bps / 100).toFixed(2)
export const date = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

export function gapLabel(cents: number) {
  if (cents === 0) return 'Exactly on budget'
  return `${exact.format(Math.abs(cents) / 100)} ${cents > 0 ? 'over' : 'under'} budget`
}

type MapEstimate = Pick<NonNullable<Result['estimate']>, 'payment' | 'gap' | 'band'>

// Keep labels short unless rounding would imply a tie or a different map color.
export function mapPayment({ payment, gap, band }: MapEstimate) {
  const budget = payment - gap
  const rounded = Math.round(payment / 100) * 100
  if ((rounded === budget && gap !== 0) || budgetBand(rounded, budget) !== band) {
    return exact.format(payment / 100)
  }
  return dollars.format(payment / 100)
}
