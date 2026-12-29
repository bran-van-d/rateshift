import { expect, it } from 'vitest'
import { budgetBand, explore } from './domain/explore'
import { mapPayment } from './format'

it('shows the extra cent that puts Allston over a $3,095 budget at 3.25%', () => {
  const allston = explore(325, 309_500).results.find((row) => row.id === 'allston')?.estimate
  if (!allston) throw new Error('Missing Allston estimate')
  expect(allston.gap).toBe(1)
  expect(mapPayment(allston)).toBe('$3,095.01')
})

it.each([
  [299_999, '$3,000'],
  [300_001, '$3,000.01'],
  [399_949, '$3,999'],
  [399_950, '$3,999.50'],
  [399_999, '$3,999.99'],
  [400_000, '$4,000'],
  [400_049, '$4,000.49'],
  [400_050, '$4,001'],
  [500_001, '$5,000.01'],
] as const)('formats %i cents at a $4,000 target as %s', (payment, label) => {
  const estimate = {
    payment,
    gap: payment - 400_000,
    band: budgetBand(payment, 400_000),
  }
  expect(mapPayment(estimate)).toBe(label)
})
