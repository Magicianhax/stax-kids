import { COMPANIES } from './catalog.js'
import { createCache, fetchJson } from './http.js'

/** Priced too, so network fees can be shown in dollars. */
export const SOL_ID = 'solana'

export type Market = { priceUsd: number; change24h: number | null; image: string; updatedAt: number }

function request<T>(path: string, params: Record<string, string>): Promise<T> {
  const key = process.env.COINGECKO_API_KEY
  const isPro = Boolean(key) && process.env.COINGECKO_PLAN === 'pro'
  const base = isPro ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3'
  const headers: Record<string, string> = key ? { [isPro ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key']: key } : {}
  return fetchJson<T>('CoinGecko', `${base}${path}?${new URLSearchParams(params)}`, { headers })
}

type MarketRow = {
  id: string
  current_price: number | null
  price_change_percentage_24h: number | null
  image: string
  last_updated: string
}

// A Demo key allows 10,000 calls a month. Two minutes keeps a server that is busy all day under 800 a day.
const marketCache = createCache<Map<string, Market>>(2 * 60_000)

export function getMarkets(): Promise<Map<string, Market>> {
  return marketCache('all', async () => {
    const rows = await request<MarketRow[]>('/coins/markets', {
      vs_currency: 'usd',
      ids: [...COMPANIES.map((company) => company.id), SOL_ID].join(','),
      per_page: '100',
    })
    const markets = new Map<string, Market>()
    for (const row of rows) {
      if (row.current_price === null) continue
      markets.set(row.id, {
        priceUsd: row.current_price,
        change24h: row.price_change_percentage_24h,
        image: row.image,
        updatedAt: Date.parse(row.last_updated),
      })
    }
    return markets
  })
}

/** Seconds a chart stays fresh. A day moves by the minute, a month does not. */
export const chartMaxAge = (days: number) => (days === 1 ? 10 * 60 : 60 * 60)

const dayCache = createCache<[number, number][]>(chartMaxAge(1) * 1000)
const chartCache = createCache<[number, number][]>(chartMaxAge(30) * 1000)

export function getChart(id: string, days: number): Promise<[number, number][]> {
  return (days === 1 ? dayCache : chartCache)(`${id}:${days}`, async () => {
    const { prices } = await request<{ prices: [number, number][] }>(`/coins/${id}/market_chart`, {
      vs_currency: 'usd',
      days: String(days),
    })
    return thin(prices, 90)
  })
}

/** Keep the first and last point, and evenly spaced ones between. */
export function thin<T>(points: T[], max: number): T[] {
  if (points.length <= max) return points
  return Array.from({ length: max }, (_, i) => points[Math.round((i * (points.length - 1)) / (max - 1))]!)
}

const rateCache = createCache<number>(60 * 60_000)

/** How much of `currency` one US dollar buys, from the USDC price CoinGecko reports in both. */
export function getUsdRate(currency: string): Promise<number> {
  return rateCache(currency, async () => {
    if (currency === 'usd') return 1
    const data = await request<{ 'usd-coin'?: Record<string, number> }>('/simple/price', {
      ids: 'usd-coin',
      vs_currencies: `usd,${currency}`,
      precision: 'full',
    })
    const usd = data['usd-coin']?.usd
    const local = data['usd-coin']?.[currency]
    if (!usd || !local) throw new Error(`No ${currency} rate`)
    return local / usd
  })
}
