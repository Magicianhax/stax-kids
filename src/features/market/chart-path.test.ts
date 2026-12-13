import { expect, it } from 'vitest'

import { chartPaths, describeMove } from './chart-path'

it('draws from edge to edge and stays inside the box', () => {
  const paths = chartPaths(
    [
      [0, 10],
      [5, 20],
      [10, 15],
    ],
    100,
    50,
  )
  expect(paths?.line).toBe('M0.0 44.0L50.0 6.0L100.0 25.0')
  expect(chartPaths([[0, 1]], 100, 50)).toBeUndefined()
})

it('draws a flat price through the middle', () => {
  const flat: [number, number][] = [
    [0, 5],
    [10, 5],
  ]
  expect(chartPaths(flat, 100, 50)?.line).toBe('M0.0 25.0L100.0 25.0')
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
