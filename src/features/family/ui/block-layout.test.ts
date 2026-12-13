import { describe, expect, it } from 'vitest'

import { type Block, layoutBlocks, liftShares } from './block-layout'

const PHONE = 358
const area = (block: Block) => block.width * block.height
const overlap = (a: Block, b: Block) =>
  a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5

describe('blocks', () => {
  it('makes a company worth more take more of the screen', () => {
    const { blocks } = layoutBlocks([7.34, 3.88, 2.02], PHONE)
    const [netflix, microsoft, coke] = blocks.map(area)
    expect(netflix).toBeGreaterThan(microsoft)
    expect(microsoft).toBeGreaterThan(coke)
    expect(netflix / (netflix + microsoft + coke)).toBeCloseTo(7.34 / 13.24, 1)
  })

  it('gives a single company the whole space', () => {
    const { blocks, height } = layoutBlocks([5], PHONE)
    expect(blocks).toEqual([{ x: 0, y: 0, width: PHONE, height }])
  })

  it('never overlaps, spills out, or becomes too small to read', () => {
    const families = [[1], [100, 1], [5, 5, 5], [50, 0.2, 0.1], [9, 8, 7, 6, 5, 4, 3, 2, 1], Array(13).fill(1), [0, 0]]
    for (const values of families) {
      for (const width of [320, PHONE, 528]) {
        const { blocks, height } = layoutBlocks(values, width)
        expect(blocks).toHaveLength(values.length)
        blocks.forEach((block, i) => {
          expect(block.width).toBeGreaterThan(90)
          expect(block.height).toBeGreaterThan(100)
          expect(block.x + block.width).toBeLessThanOrEqual(width + 0.5)
          expect(block.y + block.height).toBeLessThanOrEqual(height + 0.5)
          for (const other of blocks.slice(i + 1)) expect(overlap(block, other)).toBe(false)
        })
      }
    }
  })

  it('lifts small shares without changing the total', () => {
    const shares = liftShares([98, 1, 1], 0.1)
    expect(shares.slice(1)).toEqual([0.1, 0.1])
    expect(shares.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1)
  })
})
