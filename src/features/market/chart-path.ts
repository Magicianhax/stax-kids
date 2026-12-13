export type Prices = [time: number, price: number][]

/**
 * Keep the points that give a line its shape and drop the jitter between them (largest triangle,
 * three buckets). Every point kept is a real price, so what a finger reads is never made up.
 */
export function simplify(prices: Prices, max: number): Prices {
  if (prices.length <= max || max < 3) return prices
  const size = (prices.length - 2) / (max - 2)
  const kept: Prices = [prices[0]]
  for (let bucket = 0; bucket < max - 2; bucket++) {
    const start = Math.floor(bucket * size) + 1
    const end = Math.floor((bucket + 1) * size) + 1
    const next = prices.slice(end, Math.min(Math.floor((bucket + 2) * size) + 1, prices.length))
    const nextTime = mean(next.map(([time]) => time))
    const nextPrice = mean(next.map(([, price]) => price))
    const [lastTime, lastPrice] = kept[kept.length - 1]
    let best = prices[start]
    let bestArea = -1
    for (const point of prices.slice(start, end)) {
      const area = Math.abs(
        (lastTime - nextTime) * (point[1] - lastPrice) - (lastTime - point[0]) * (nextPrice - lastPrice),
      )
      if (area > bestArea) [best, bestArea] = [point, area]
    }
    kept.push(best)
  }
  return [...kept, prices[prices.length - 1]]
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

type Point = { x: number; y: number }

/** A smooth price line, the area under it, and where each price sits on it. */
export function chartShape(prices: Prices, width: number, height: number) {
  if (prices.length < 2) return undefined
  // Leaves room for the marker at the very first, last, highest and lowest price.
  const pad = 10
  const times = prices.map(([time]) => time)
  const values = prices.map(([, value]) => value)
  const [start, end] = [times[0], times[times.length - 1]]
  const [low, high] = [Math.min(...values), Math.max(...values)]
  const points = prices.map(([time, value]) => ({
    x: pad + ((time - start) / (end - start || 1)) * (width - pad * 2),
    // A price that never moved is drawn through the middle.
    y: high === low ? height / 2 : pad + (1 - (value - low) / (high - low)) * (height - pad * 2),
  }))
  const line = smooth(points)
  const last = points[points.length - 1]
  return { area: `${line}L${last.x.toFixed(1)} ${height}L${points[0].x.toFixed(1)} ${height}Z`, line, points }
}

/** A curve through every point that never rises above or dips below the prices it joins. */
function smooth(points: Point[]): string {
  const slopes = points.slice(1).map((point, i) => (point.y - points[i].y) / (point.x - points[i].x || 1))
  const tangents = points.map((_, i) => {
    const [before, after] = [slopes[i - 1], slopes[i]]
    if (before === undefined) return after
    if (after === undefined) return before
    // Flat at every peak and dip, otherwise the gentler of the two sides.
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  })
  const at = (n: number) => n.toFixed(1)
  return points
    .map((point, i) => {
      if (!i) return `M${at(point.x)} ${at(point.y)}`
      const from = points[i - 1]
      const third = (point.x - from.x) / 3
      return `C${at(from.x + third)} ${at(from.y + tangents[i - 1] * third)} ${at(point.x - third)} ${at(point.y - tangents[i] * third)} ${at(point.x)} ${at(point.y)}`
    })
    .join('')
}

/** The price closest to a finger. Past either edge, the first or last one. */
export function nearestPoint(points: { x: number }[], x: number): number {
  let nearest = 0
  for (let i = 1; i < points.length; i++) {
    if (Math.abs(points[i].x - x) < Math.abs(points[nearest].x - x)) nearest = i
  }
  return nearest
}

/** The chart is zoomed to fit, so say how big the move really was. */
export function describeMove(prices: Prices): string {
  const first = prices[0]?.[1]
  const last = prices[prices.length - 1]?.[1]
  if (!first || !last) return ''
  const percent = (last / first - 1) * 100
  if (Math.abs(percent) < 0.05) return 'The price did not change'
  return `The price went ${percent > 0 ? 'up' : 'down'} ${Math.abs(percent).toFixed(1)}%`
}
