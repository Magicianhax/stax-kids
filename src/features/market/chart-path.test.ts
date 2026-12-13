import { expect, it } from 'vitest'

import { chartShape, describeMove, nearestPoint, type Prices } from './chart-path'

it('draws from side to side and leaves room for the marker', () => {
  const shape = chartShape(
    [
      [0, 10],
      [5, 20],
      [10, 15],
    ],
    100,
    50,
  )
  expect(shape?.line).toBe('M14.0 36.0L50.0 14.0L86.0 25.0')
  expect(shape?.points[1]).toEqual({ x: 50, y: 14 })
  expect(chartShape([[0, 1]], 100, 50)).toBeUndefined()
})

it('draws a flat price through the middle', () => {
  const flat: Prices = [
    [0, 5],
    [10, 5],
  ]
  expect(chartShape(flat, 100, 50)?.line).toBe('M14.0 25.0L86.0 25.0')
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
