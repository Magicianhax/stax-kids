/** Run `work` over items a few at a time, one batch after another, keeping their order. */
export async function inBatches<T, R>(items: T[], size: number, work: (batch: T[]) => Promise<R[]>): Promise<R[]> {
  const step = Math.max(1, Math.floor(size))
  const results: R[] = []
  for (let start = 0; start < items.length; start += step) {
    results.push(...(await work(items.slice(start, start + step))))
  }
  if (results.length !== items.length) throw new Error('The wallet did not sign every purchase.')
  return results
}
