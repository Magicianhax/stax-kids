export type Prices = [time: number, price: number][]

/** SVG paths for a price line and the area under it, and where each price sits on it. */
export function chartShape(prices: Prices, width: number, height: number) {
  if (prices.length < 2) return undefined
  // Leaves room for the marker at the highest and lowest price.
  const pad = 8
  const times = prices.map(([time]) => time)
  const values = prices.map(([, value]) => value)
  const [start, end] = [times[0], times[times.length - 1]]
  const [low, high] = [Math.min(...values), Math.max(...values)]
  const points = prices.map(([time, value]) => ({
    x: ((time - start) / (end - start || 1)) * width,
    // A price that never moved is drawn through the middle.
    y: high === low ? height / 2 : pad + (1 - (value - low) / (high - low)) * (height - pad * 2),
  }))
  const line = points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  return { area: `${line}L${width} ${height}L0 ${height}Z`, line, points }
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
