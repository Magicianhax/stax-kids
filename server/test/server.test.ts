import { afterEach, describe, expect, it, vi } from 'vitest'

import { handle } from '../src/app.js'
import { COMPANIES } from '../src/catalog.js'
import { chartMaxAge, thin } from '../src/coingecko.js'
import { limitWrites, strongVersion } from '../src/families.js'
import { usdToUsdcRaw } from '../src/jupiter.js'
import { checkPrice } from '../src/price-check.js'
import { canBuyFrom } from '../src/region.js'
import { currentMultiplier, findOutcome, readOutcome, toShares } from '../src/solana.js'

const netflixSplit = { multiplier: '1', newMultiplier: '10', newMultiplierEffectiveTimestamp: 1_763_337_300 }

describe('share counts', () => {
  it('uses the new multiplier only once it takes effect', () => {
    const at = netflixSplit.newMultiplierEffectiveTimestamp * 1000
    expect(currentMultiplier(netflixSplit, at - 1)).toBe(1)
    expect(currentMultiplier(netflixSplit, at)).toBe(10)
    expect(currentMultiplier(undefined, at)).toBe(1)
  })

  it('values a real $2 Netflix quote at about $2 after the 10-for-1 split', () => {
    expect(toShares('318878', 10) * 62.49).toBeCloseTo(1.9927, 3)
  })
})

describe('price check', () => {
  const base = {
    usd: 2,
    rawAmount: '318878',
    slippageBps: 100,
    includedFeeUsd: 0,
    multiplier: 10,
    priceUsd: 62.49,
    priceUpdatedAt: 1_000,
    now: 2_000,
  }

  it('passes a fair price', () => {
    expect(checkPrice(base).ok).toBe(true)
  })

  it('refuses when too little comes back', () => {
    expect(checkPrice({ ...base, rawAmount: '200000' })).toMatchObject({ ok: false, reason: 'too_expensive' })
  })

  it('does not mistake an included network fee for a bad price', () => {
    const small = { ...base, usd: 1, rawAmount: '151500' }
    expect(checkPrice(small).ok).toBe(false)
    expect(checkPrice({ ...small, includedFeeUsd: 0.045 }).ok).toBe(true)
  })

  it('refuses when the price may move too far before it is bought', () => {
    expect(checkPrice({ ...base, slippageBps: 500 }).ok).toBe(false)
  })

  it('refuses an old price', () => {
    const now = base.priceUpdatedAt + 2 * 60 * 60_000
    expect(checkPrice({ ...base, now })).toMatchObject({ ok: false, reason: 'stale_price' })
  })
})

describe('reading a purchase from the chain', () => {
  const balance = (amount: string, owner = 'me', mint = 'nflx') => ({ mint, owner, uiTokenAmount: { amount } })
  const transaction = (err: unknown, pre: ReturnType<typeof balance>[], post: ReturnType<typeof balance>[]) => ({
    meta: { err, preTokenBalances: pre, postTokenBalances: post },
    transaction: { signatures: ['jupiter', 'family'] },
  })

  it('counts only what this wallet gained of this company', () => {
    const post = [balance('350'), balance('999', 'pool'), balance('5', 'me', 'other')]
    expect(readOutcome(transaction(null, [balance('100')], post), 'me', 'nflx')).toEqual({
      status: 'done',
      rawAmount: '250',
      transactionId: 'jupiter',
    })
  })

  it('handles a first purchase', () => {
    expect(readOutcome(transaction(null, [], [balance('40')]), 'me', 'nflx')).toEqual({
      status: 'done',
      rawAmount: '40',
      transactionId: 'jupiter',
    })
  })

  it('reports failure and not-yet-known separately', () => {
    expect(readOutcome(transaction({ code: 1 }, [], []), 'me', 'nflx')).toEqual({ status: 'failed' })
    expect(readOutcome(null, 'me', 'nflx')).toEqual({ status: 'pending' })
  })
})

describe('requests', () => {
  const post = (path: string, body: unknown) =>
    handle(new Request(`http://x${path}`, { method: 'POST', body: JSON.stringify(body) }))

  it('rejects unknown routes, companies and amounts before calling anyone', async () => {
    const wallet = 'So11111111111111111111111111111111111111112'
    expect((await handle(new Request('http://x/nope'))).status).toBe(404)
    expect((await handle(new Request('http://x/v1/chart?id=dogecoin'))).status).toBe(400)
    expect((await handle(new Request('http://x/v1/chart?id=apple-xstock&days=2'))).status).toBe(400)
    expect((await post('/v1/quote', { companyId: 'apple-xstock', usd: 5_000, wallet })).status).toBe(400)
    expect((await post('/v1/quote', { companyId: 'apple-xstock', usd: 2, wallet: 'nope' })).status).toBe(400)
  })
})

it('refreshes a day chart more often than a longer one', () => {
  expect(chartMaxAge(1)).toBeLessThan(chartMaxAge(7))
  expect(chartMaxAge(7)).toBe(chartMaxAge(90))
})

it('keeps chart ends when thinning', () => {
  const result = thin(
    Array.from({ length: 721 }, (_, i) => i),
    90,
  )
  expect([result.length, result[0], result.at(-1)]).toEqual([90, 0, 720])
})

it('converts dollars to USDC units exactly', () => {
  expect(usdToUsdcRaw(2.35)).toBe('2350000')
})

it('lists each company once', () => {
  expect(new Set(COMPANIES.map((company) => company.mint)).size).toBe(COMPANIES.length)
})

describe('finding a purchase again', () => {
  const startedAt = 1_797_000_000_000
  const bought = {
    meta: {
      err: null,
      postTokenBalances: [{ mint: 'nflx', owner: 'me', uiTokenAmount: { amount: '500' } }],
      preTokenBalances: [],
    },
    transaction: { signatures: ['jupiter', 'mine'] },
  }
  const find = () => findOutcome('mine', 'me', 'nflx', startedAt)

  /** Jupiter paid the fee, so the purchase is listed under Jupiter's signature and not the wallet's. */
  function solana(history: { signature: string; blockTime: number | null }[], transactions: Record<string, unknown>) {
    vi.stubGlobal('fetch', async (_: string, init: { body: string }) => {
      const { method, params } = JSON.parse(init.body)
      return Response.json({ result: method === 'getTransaction' ? (transactions[params[0]] ?? null) : history })
    })
  }
  afterEach(() => vi.unstubAllGlobals())

  it('finds one the app never heard back about, however long ago it was', async () => {
    const later = { blockTime: startedAt / 1000 + 86_400, signature: 'unrelated' }
    solana([later, { blockTime: startedAt / 1000 + 20, signature: 'jupiter' }], { jupiter: bought })
    expect(await find()).toEqual({ rawAmount: '500', status: 'done', transactionId: 'jupiter' })
  })

  it('is pending only when the whole time was searched', async () => {
    solana([], {})
    expect(await find()).toEqual({ status: 'pending' })
  })

  it('never calls a purchase missing when it could not look properly', async () => {
    solana([{ blockTime: startedAt / 1000 + 20, signature: 'jupiter' }], {})
    await expect(find()).rejects.toThrow('did not return it')
    solana(
      Array.from({ length: 1_000 }, (_, i) => ({ blockTime: startedAt / 1000 + 90_000, signature: `busy-${i}` })),
      {},
    )
    await expect(find()).rejects.toThrow('too many')
  })
})

describe('regions', () => {
  const from = (country?: string, region = '') =>
    canBuyFrom(
      new Headers(country ? { 'x-vercel-ip-country': country, 'x-vercel-ip-country-region': region } : undefined),
    )

  it('blocks the countries where the issuer does not sell', async () => {
    for (const country of ['US', 'PR', 'GB', 'CA', 'AU', 'NG', 'PH', 'RU', 'IR']) expect(from(country)).toBe(false)
    for (const country of ['PK', 'DE', 'SG', 'BR', undefined]) expect(from(country)).toBe(true)
    expect(from('UA', '30')).toBe(true)
    expect(from('UA', '43')).toBe(false)
  })

  it('refuses a quote before asking anyone for a price', async () => {
    const response = await handle(
      new Request('http://x/v1/quote', { body: '{}', headers: { 'x-vercel-ip-country': 'US' }, method: 'POST' }),
    )
    expect(response.status).toBe(451)
    expect((await response.json()).error.code).toBe('region')
  })
})

describe('saved families', () => {
  const id = 'a'.repeat(64)
  const call = async (method: string, body?: unknown, secret = id) => {
    const response = await handle(
      new Request('http://x/v1/family', {
        body: body ? JSON.stringify(body) : undefined,
        headers: { authorization: `Bearer ${secret}` },
        method,
      }),
    )
    return { body: await response.json(), status: response.status }
  }

  it('keeps one copy per secret and refuses to write over a newer one', async () => {
    expect((await call('GET')).body).toEqual({ saved: null })
    const first = (await call('PUT', { data: 'b25l' })).body.version
    expect((await call('PUT', { data: 'dHdv' })).status).toBe(409)
    const second = (await call('PUT', { data: 'dHdv', version: first })).body.version
    expect((await call('PUT', { data: 'b2xk', version: first })).status).toBe(409)
    expect((await call('GET')).body).toEqual({ saved: { data: 'dHdv', version: second } })
    expect((await call('GET', undefined, 'b'.repeat(64))).body).toEqual({ saved: null })
    await call('DELETE')
    expect((await call('GET')).body).toEqual({ saved: null })
  })

  it('writes on top of a version that was read compressed', async () => {
    const secret = 'c'.repeat(64)
    const { version } = (await call('PUT', { data: 'b25l' }, secret)).body
    expect(strongVersion(`W/${version}`)).toBe(version)
    expect((await call('PUT', { data: 'dHdv', version: `W/${version}` }, secret)).status).toBe(200)
  })

  it('needs a whole secret and real data', async () => {
    expect((await call('GET', undefined, 'short')).status).toBe(400)
    expect((await call('PUT', { data: '{"name":"Zara"}' })).status).toBe(400)
  })

  it('slows down a caller that keeps writing', () => {
    for (let i = 0; i < 30; i++) limitWrites('busy', 1_000)
    expect(() => limitWrites('busy', 2_000)).toThrow('Too many')
    expect(() => limitWrites('other', 2_000)).not.toThrow()
    expect(() => limitWrites('busy', 70_000)).not.toThrow()
  })
})
