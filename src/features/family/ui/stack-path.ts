/** The smallest share that is still drawn as a visible layer. */
const MIN_SHARE = 0.12

/** Share of the total for each value. Tiny ones are lifted so every company can be seen. */
export function layerShares(values: number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0)
  if (total <= 0) return values.map(() => 1 / values.length)
  const lifted = values.map((value) => Math.max(value / total, MIN_SHARE))
  const sum = lifted.reduce((all, share) => all + share, 0)
  return lifted.map((share) => share / sum)
}

/** One path per layer, top to bottom. Each runs to the bottom edge, so the next one is drawn over it. */
export function stackPaths(values: number[], width: number, height: number): string[] {
  const rise = Math.min(14, height / 4)
  const usable = height - rise * 2
  let top = rise
  return layerShares(values).map((share) => {
    const left = (top + rise).toFixed(1)
    const right = (top - rise).toFixed(1)
    top += share * usable
    return [
      `M0 ${left}`,
      `C${(width * 0.34).toFixed(1)} ${left} ${(width * 0.42).toFixed(1)} ${right} ${(width * 0.78).toFixed(1)} ${right}`,
      `L${width} ${right}L${width} ${height}L0 ${height}Z`,
    ].join('')
  })
}
