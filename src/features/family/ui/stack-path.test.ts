import { expect, it } from 'vitest'

import { layerShares, stackPaths } from './stack-path'

const total = (shares: number[]) => shares.reduce((sum, share) => sum + share, 0)

it('gives each company its share of the stack', () => {
  expect(layerShares([6, 3, 3])).toEqual([0.5, 0.25, 0.25])
})

it('keeps a tiny holding visible and still fills the stack', () => {
  const shares = layerShares([1000, 1])
  expect(shares[1]).toBeGreaterThan(0.1)
  expect(total(shares)).toBeCloseTo(1)
})

it('copes with holdings worth nothing', () => {
  expect(total(layerShares([0, 0]))).toBeCloseTo(1)
})

it('draws one layer per company, inside the card', () => {
  const paths = stackPaths([5, 3, 1], 300, 80)
  expect(paths).toHaveLength(3)
  expect(paths[0].startsWith('M0 28.0')).toBe(true)
  for (const number of paths.join(' ').match(/-?\d+(\.\d+)?/g) ?? []) {
    expect(Number(number)).toBeGreaterThanOrEqual(0)
    expect(Number(number)).toBeLessThanOrEqual(300)
  }
})
