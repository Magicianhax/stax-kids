export type Block = { x: number; y: number; width: number; height: number }

/** No block gets smaller than this, so its logo and value always fit. */
const MIN_WIDTH = 100
const MIN_HEIGHT = 112
const GAP = 6

/** More companies need more room, so the stack grows down the page instead of shrinking its blocks. */
function stackHeight(count: number): number {
  if (count <= 1) return 220
  if (count === 2) return 320
  return 430 + Math.max(0, Math.ceil((count - 4) / 2)) * 120
}

/** Shares of the whole, with tiny ones lifted to `min` and the others giving up that room evenly. */
export function liftShares(values: number[], min: number): number[] {
  const floor = Math.min(min, 1 / values.length)
  const total = values.reduce((sum, value) => sum + value, 0)
  const shares = values.map((value) => (total > 0 ? value / total : 1 / values.length))
  const lifted = new Set<number>()
  for (;;) {
    const free = 1 - lifted.size * floor
    const rest = shares.reduce((sum, share, i) => sum + (lifted.has(i) ? 0 : share), 0)
    const result = shares.map((share, i) => (lifted.has(i) ? floor : (share / rest) * free))
    // Making room for one can push the next one under, so look again until none is.
    const small = result.findIndex((share, i) => !lifted.has(i) && share < floor - 1e-9)
    if (small < 0) return result
    lifted.add(small)
  }
}

/**
 * Fill a rectangle with one block per value, as large as its share allows. Blocks sit in rows, and
 * rows are chosen to keep every block as close to square as possible. Values must be sorted from
 * largest to smallest.
 */
export function layoutBlocks(values: number[], width: number): { blocks: Block[]; height: number } {
  const height = stackHeight(values.length)
  const total = values.reduce((sum, value) => sum + value, 0)
  const shares = values.map((value) => (total > 0 ? value / total : 1 / values.length))
  const rows = chooseRows(shares, width, height)
  const rowShares = liftShares(
    rows.map((row) => row.reduce((sum, share) => sum + share, 0)),
    MIN_HEIGHT / height,
  )
  const blocks: Block[] = []
  let y = 0
  rows.forEach((row, i) => {
    const rowHeight = rowShares[i] * height
    let x = 0
    for (const share of liftShares(row, MIN_WIDTH / width)) {
      blocks.push(inset({ x, y, width: share * width, height: rowHeight }, width, height))
      x += share * width
    }
    y += rowHeight
  })
  return { blocks, height }
}

/** Split the shares into rows, trying every split and keeping the one whose blocks are most square. */
function chooseRows(shares: number[], width: number, height: number): number[][] {
  const perRow = Math.max(1, Math.floor(width / MIN_WIDTH))
  // best[n] is the best way to place the first n shares.
  const best: { cost: number; rows: number[][] }[] = [{ cost: 0, rows: [] }]
  for (let end = 1; end <= shares.length; end++) {
    for (let start = Math.max(0, end - perRow); start < end; start++) {
      const row = shares.slice(start, end)
      const cost = best[start].cost + stretch(row, width, height)
      if (!best[end] || cost < best[end].cost) best[end] = { cost, rows: [...best[start].rows, row] }
    }
  }
  return best[shares.length].rows
}

/** How far from square the blocks in a row would be. */
function stretch(row: number[], width: number, height: number): number {
  const sum = row.reduce((all, share) => all + share, 0)
  const rowHeight = Math.max(sum * height, MIN_HEIGHT)
  return liftShares(row, MIN_WIDTH / width)
    .map((share) => Math.log((share * width) / rowHeight) ** 2)
    .reduce((all, cost) => all + cost, 0)
}

/** Leave a gap between blocks, and none around the outside. */
function inset(block: Block, width: number, height: number): Block {
  const left = block.x < 1 ? 0 : GAP / 2
  const top = block.y < 1 ? 0 : GAP / 2
  const right = block.x + block.width > width - 1 ? 0 : GAP / 2
  const bottom = block.y + block.height > height - 1 ? 0 : GAP / 2
  return {
    x: block.x + left,
    y: block.y + top,
    width: block.width - left - right,
    height: block.height - top - bottom,
  }
}
