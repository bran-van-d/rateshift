import { describe, expect, it } from 'vitest'
import { finishEdit, type NumberRange, parseNumber } from './numberEdit'

const rate: NumberRange = { unit: '%', min: 0, max: 1200 }
const budget: NumberRange = { unit: '$', min: 1, max: 100000 }

describe('number edits', () => {
  it('rejects a 13% rate on blur or Enter without keeping the 1% preview', () => {
    expect(parseNumber('1', rate)).toBe(100)
    expect(finishEdit(700, parseNumber('13', rate), false)).toEqual({ value: 700, rejected: true })
  })

  it('rejects an out-of-range budget after a valid prefix', () => {
    expect(parseNumber('10000', budget)).toBe(10000)
    expect(finishEdit(4000, parseNumber('100001', budget), false)).toEqual({
      value: 4000,
      rejected: true,
    })
  })

  it.each(['', '.', '6.', '6.399'])(
    'restores the rate after an incomplete or invalid "%s"',
    (text) => {
      expect(finishEdit(700, parseNumber(text, rate), false)).toEqual({
        value: 700,
        rejected: true,
      })
    },
  )

  it('cancels valid and invalid edits silently on Escape', () => {
    expect(finishEdit(700, parseNumber('3.25', rate), true)).toEqual({
      value: 700,
      rejected: false,
    })
    expect(finishEdit(4000, parseNumber('5,0', budget), true)).toEqual({
      value: 4000,
      rejected: false,
    })
  })

  it('commits exact basis points, zero interest and grouped whole dollars', () => {
    expect(finishEdit(700, parseNumber('6.39', rate), false)).toEqual({
      value: 639,
      rejected: false,
    })
    expect(finishEdit(700, parseNumber('0', rate), false)).toEqual({ value: 0, rejected: false })
    expect(finishEdit(4000, parseNumber('5,000', budget), false)).toEqual({
      value: 5000,
      rejected: false,
    })
  })
})
