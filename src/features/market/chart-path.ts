/** SVG paths for a price line and the area under it. */
export function chartPaths(prices: [number, number][], width: number, height: number) {
  if (prices.length < 2) return undefined
  const pad = 6
  const times = prices.map(([time]) => time)
  const values = prices.map(([, value]) => value)
  const [start, end] = [times[0], times[times.length - 1]]
  const [low, high] = [Math.min(...values), Math.max(...values)]
  const x = (time: number) => ((time - start) / (end - start || 1)) * width
  // A price that never moved is drawn through the middle.
  const y = (value: number) =>
    high === low ? height / 2 : pad + (1 - (value - low) / (high - low)) * (height - pad * 2)
  const line = prices.map(([time, value], i) => `${i ? 'L' : 'M'}${x(time).toFixed(1)} ${y(value).toFixed(1)}`).join('')
  return { area: `${line}L${width} ${height}L0 ${height}Z`, line }
}

/** The chart is zoomed to fit, so say how big the move really was. */
export function describeMove(prices: [number, number][]): string {
  const first = prices[0]?.[1]
  const last = prices[prices.length - 1]?.[1]
  if (!first || !last) return ''
  const percent = (last / first - 1) * 100
  if (Math.abs(percent) < 0.05) return 'The price did not change'
  return `The price went ${percent > 0 ? 'up' : 'down'} ${Math.abs(percent).toFixed(1)}%`
}
