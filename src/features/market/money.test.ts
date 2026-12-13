import { expect, it } from 'vitest'

import { formatMoney, formatPercent, suggestAmounts } from './money'

it('formats money the way each currency is written', () => {
  expect(formatMoney(29.1, 'usd')).toBe('$29.10')
  expect(formatMoney(1234567.5, 'usd')).toBe('$1,234,567.50')
  expect(formatMoney(560, 'pkr')).toBe('Rs 560')
  expect(formatMoney(3.5, 'aed')).toBe('AED 3.50')
  expect(formatMoney(-0.6, 'usd')).toBe('-$0.60')
  expect(formatMoney(-0.001, 'usd')).toBe('$0.00')
})

it('signs a move, unless there was none', () => {
  expect([4.857, -3, 0.04, -0.04].map(formatPercent)).toEqual(['+4.9%', '-3.0%', '0.0%', '0.0%'])
})

it('suggests round amounts that are always enough to buy', () => {
  for (const rate of [1, 0.86, 3.67, 18.4, 281, 1_460, 16_700, 26_300]) {
    const amounts = suggestAmounts(rate)
    expect(amounts[0] / rate).toBeGreaterThanOrEqual(1)
    expect(amounts[0] / rate).toBeLessThan(1.7)
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b))
  }
})
