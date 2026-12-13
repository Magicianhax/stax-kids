import { expect, it } from 'vitest'

import { chartShape, describeMove, nearestPoint, type Prices, simplify } from './chart-path'

const numbers = (path: string) => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)

it('places the first, last, highest and lowest price with room for the marker', () => {
  const shape = chartShape(
    [
      [0, 10],
      [5, 20],
      [10, 15],
    ],
    100,
    50,
  )
  expect(shape?.points).toEqual([
    { x: 10, y: 40 },
    { x: 50, y: 10 },
    { x: 90, y: 25 },
  ])
  expect(chartShape([[0, 1]], 100, 50)).toBeUndefined()
})

it('never curves past the highest or lowest price', () => {
  const jumpy: Prices = [3, 9, 9, 1, 8, 2, 2, 7].map((price, i) => [i, price])
  const heights = numbers(chartShape(jumpy, 300, 100)!.line).filter((_, i) => i % 2)
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(10)
  expect(Math.max(...heights)).toBeLessThanOrEqual(90)
})

it('draws a flat price through the middle', () => {
  const flat: Prices = [
    [0, 5],
    [10, 5],
  ]
  expect(chartShape(flat, 100, 50)?.points.map((point) => point.y)).toEqual([25, 25])
})

it('keeps real prices only, with both ends and the biggest spike', () => {
  const prices: Prices = Array.from({ length: 90 }, (_, i) => [i, i === 40 ? 500 : 100 + Math.sin(i)])
  const kept = simplify(prices, 24)
  expect(kept).toHaveLength(24)
  expect(kept.every((point) => prices.includes(point))).toBe(true)
  expect([kept[0], kept[23]]).toEqual([prices[0], prices[89]])
  expect(kept).toContain(prices[40])
  expect(simplify(prices.slice(0, 10), 24)).toHaveLength(10)
})

it('finds the price under a finger, even past the edges', () => {
  const points = [{ x: 0 }, { x: 40 }, { x: 100 }]
  expect([-30, 0, 19, 21, 69, 71, 400].map((x) => nearestPoint(points, x))).toEqual([0, 0, 0, 1, 1, 2, 2])
})

it('says how big the move was', () => {
  const move = (from: number, to: number) =>
    describeMove([
      [0, from],
      [1, to],
    ])
  expect(move(100, 112.34)).toBe('The price went up 12.3%')
  expect(move(100, 95)).toBe('The price went down 5.0%')
  expect(move(100, 100.01)).toBe('The price did not change')
})
