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
