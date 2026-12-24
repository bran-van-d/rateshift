import { describe, expect, it } from 'vitest'
import { dorchester } from '../data/dorchester'
import { highestFittingRate, MAX_RATE_BPS, paymentCents, principalCents } from './mortgage'

const loan = principalCents(dorchester.medianCents, 2000)

describe('30-year principal and interest', () => {
  it('finances 80% of the historical median', () => {
    expect(loan).toBe(64_000_000)
  })

  it.each([
    [0, 177778],
    [325, 278532],
    [639, 399905],
    [640, 400324],
    [700, 425794],
  ])('returns the payment in cents for %i basis points', (rate, cents) => {
    expect(paymentCents(loan, rate)).toBe(cents)
  })

  it('handles impossible, zero-only and upper-limit scenarios', () => {
    expect(highestFittingRate(loan, 100_000)).toBeNull()
    expect(highestFittingRate(loan, 177778)).toBe(0)
    expect(highestFittingRate(loan, 900_000)).toBe(MAX_RATE_BPS)
  })

  it('includes equality and finds the last affordable step', () => {
    expect(highestFittingRate(loan, 400_000)).toBe(639)
    expect(highestFittingRate(loan, 400_324)).toBe(640)
    expect(highestFittingRate(loan, 400_323)).toBe(639)
  })

  it('checks every rate step against the inverse calculation', () => {
    let previous = 0
    for (let rate = 0; rate <= MAX_RATE_BPS; rate++) {
      const payment = paymentCents(loan, rate)
      expect(payment).toBeGreaterThan(previous)
      expect(highestFittingRate(loan, payment)).toBe(rate)
      previous = payment
    }
  })

  it('a larger down payment never increases monthly cost', () => {
    let previous = Infinity
    for (let percent = 0; percent < 100; percent++) {
      const amount = principalCents(dorchester.medianCents, percent * 100)
      const payment = paymentCents(amount, 700)
      expect(payment).toBeLessThanOrEqual(previous)
      previous = payment
    }
  })
})
