import { describe, expect, it } from 'vitest'
import { neighborhoods } from '../data/boston'
import { budgetBand, estimate, explore } from './explore'
import { monthlyFactor } from './mortgage'

describe('Boston 2025 single-family sales through December 5', () => {
  it('reconciles the 25 districts to the published 753 citywide sales', () => {
    expect(neighborhoods).toHaveLength(25)
    expect(new Set(neighborhoods.map(({ id }) => id)).size).toBe(25)
    expect(neighborhoods.reduce((n, area) => n + area.sales, 0)).toBe(753)
    expect(neighborhoods.filter((area) => area.sales === 0)).toHaveLength(7)
    expect(neighborhoods.filter((area) => area.sales > 0 && area.sales < 10)).toHaveLength(4)
    for (const area of neighborhoods) {
      expect(area.medianCents === null).toBe(area.sales === 0)
    }
  })

  it('includes ten sales and excludes smaller samples and missing medians', () => {
    const area = { id: 'allston', name: 'Allston', sales: 10, medianCents: 88_895_000 }
    const factor = monthlyFactor(700)
    expect(estimate(area, factor, 400_000)).toEqual({
      price: 88_895_000,
      loan: 71_116_000,
      payment: 473_137,
      gap: 73_137,
      band: 'apricot',
    })
    expect(estimate({ ...area, sales: 9 }, factor, 400_000)).toBeNull()
    expect(estimate({ ...area, medianCents: null }, factor, 400_000)).toBeNull()
  })

  it('keeps all rows in a stable order while six more neighborhoods come within budget', () => {
    const high = explore(700, 400_000)
    const low = explore(325, 400_000)
    expect(high).toMatchObject({ total: 14, fitting: 4 })
    expect(low).toMatchObject({ total: 14, fitting: 10 })
    expect(high.results.map((row) => row.id)).toEqual(low.results.map((row) => row.id))
    const fits = (view: typeof high) =>
      view.results.filter((row) => row.estimate && row.estimate.gap <= 0).map((row) => row.name)
    expect(fits(high)).toEqual(['East Boston', 'Hyde Park', 'Mattapan', 'Roxbury'])
    expect(fits(low).filter((name) => !fits(high).includes(name))).toEqual([
      'Allston',
      'Brighton',
      'Dorchester',
      'Roslindale',
      'South Boston',
      'West Roxbury',
    ])
  })

  it('changes payment, count and color together at the Dorchester threshold', () => {
    const lower = explore(639, 400_000)
    const upper = explore(640, 400_000)
    expect(lower.fitting).toBe(5)
    expect(upper.fitting).toBe(4)
    expect(lower.results.find((row) => row.id === 'dorchester')?.estimate).toMatchObject({
      payment: 399_905,
      band: 'mint',
      gap: -95,
    })
    expect(upper.results.find((row) => row.id === 'dorchester')?.estimate).toMatchObject({
      payment: 400_324,
      band: 'apricot',
      gap: 324,
    })
  })

  it('never counts areas without an estimate, even at the highest budget', () => {
    expect(explore(0, 10_000_000)).toMatchObject({ total: 14, fitting: 14 })
    expect(explore(1200, 100)).toMatchObject({ total: 14, fitting: 0 })
  })
})

it.each([
  [300_000, 'teal'],
  [300_001, 'mint'],
  [400_000, 'mint'],
  [400_001, 'apricot'],
  [500_000, 'apricot'],
  [500_001, 'coral'],
] as const)('colors a %i-cent payment %s at a $4,000 target', (cents, color) => {
  expect(budgetBand(cents, 400_000)).toBe(color)
})
