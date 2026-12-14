import { z } from 'zod'

import { COMPANIES, findCompany } from './catalog.js'
import { chartMaxAge, getChart, getMarkets, getUsdRate, SOL_ID } from './coingecko.js'
import { AppError } from './errors.js'
import { limitWrites, readFamily, removeFamily, writeFamily } from './families.js'
import { execute, getOrder } from './jupiter.js'
import { checkPrice } from './price-check.js'
import { canBuyFrom, requireRegion } from './region.js'
import { findOutcome, getMultipliers, getOutcome } from './solana.js'

const address = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/)
const signature = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{64,88}$/)
const companyId = z.string().refine((id) => findCompany(id) !== undefined, 'Unknown company')

const companiesQuery = z.object({
  currency: z
    .string()
    .regex(/^[a-z]{3}$/)
    .default('usd'),
})
const chartQuery = z.object({ id: companyId, days: z.enum(['1', '7', '30', '90']).default('30').transform(Number) })
const quoteBody = z.object({ companyId, usd: z.number().min(1).max(100), wallet: address })
const executeBody = z.object({
  companyId,
  wallet: address,
  requestId: z.string().min(1).max(100),
  signedTransaction: z.string().min(1).max(4_000),
})
const statusQuery = z.object({ companyId, wallet: address, signature, startedAt: z.coerce.number().int().positive() })

async function companies(url: URL) {
  const { currency } = companiesQuery.parse(Object.fromEntries(url.searchParams))
  const [markets, multipliers, rate] = await Promise.all([getMarkets(), getMultipliers(), getUsdRate(currency)])
  return {
    currency,
    rate,
    companies: COMPANIES.flatMap((company) => {
      const market = markets.get(company.id)
      const multiplier = multipliers.get(company.id)
      return market && multiplier ? [{ ...company, ...market, multiplier }] : []
    }),
  }
}

async function chart(url: URL) {
  const { id, days } = chartQuery.parse(Object.fromEntries(url.searchParams))
  return { id, days, prices: await getChart(id, days) }
}

async function quote(body: unknown) {
  const input = quoteBody.parse(body)
  const company = findCompany(input.companyId)!
  const [markets, multipliers, order] = await Promise.all([
    getMarkets(),
    getMultipliers(),
    getOrder(company.mint, input.usd, input.wallet),
  ])
  const market = markets.get(company.id)
  const sol = markets.get(SOL_ID)
  const multiplier = multipliers.get(company.id)
  if (!market || !sol || !multiplier)
    throw new AppError('no_price', `There is no price for ${company.name} right now.`, 503)

  const feeLamports = order.rentFeeLamports + order.signatureFeeLamports + order.prioritizationFeeLamports
  const feeUsd = (feeLamports / 1e9) * sol.priceUsd
  const check = checkPrice({
    usd: input.usd,
    rawAmount: order.outAmount,
    slippageBps: order.slippageBps,
    includedFeeUsd: order.gasless ? feeUsd : 0,
    multiplier,
    priceUsd: market.priceUsd,
    priceUpdatedAt: market.updatedAt,
    now: Date.now(),
  })
  if (!check.ok) {
    const message =
      check.reason === 'stale_price'
        ? `The ${company.name} price is out of date. Try again later.`
        : `${company.name} costs too much to buy right now. $${input.usd.toFixed(2)} would get you $${check.valueUsd.toFixed(2)}.`
    throw new AppError(check.reason, message, 409)
  }
  if (!order.transaction) {
    throw new AppError('cannot_pay', order.errorMessage ?? 'This wallet needs USDC, and a little SOL for fees.', 409)
  }
  return {
    companyId: company.id,
    usd: input.usd,
    valueUsd: check.valueUsd,
    /** Paid on top of the purchase. Zero when it is already taken out of it. */
    feeUsd: order.gasless ? 0 : feeUsd,
    requestId: order.requestId,
    transaction: order.transaction,
  }
}

async function runExecute(body: unknown) {
  const input = executeBody.parse(body)
  const result = await execute(input.signedTransaction, input.requestId)
  if (result.status !== 'Success' || !result.signature) {
    throw new AppError('not_bought', result.error ?? 'The purchase did not go through.', 409)
  }
  const mint = findCompany(input.companyId)!.mint
  const outcome = await getOutcome(result.signature, input.wallet, mint).catch(() => ({ status: 'pending' as const }))
  return outcome
}

function status(url: URL) {
  const input = statusQuery.parse(Object.fromEntries(url.searchParams))
  return findOutcome(input.signature, input.wallet, findCompany(input.companyId)!.mint, input.startedAt)
}

const familyId = z.string().regex(/^[0-9a-f]{64}$/)
const familyBody = z.object({
  data: z.base64().min(1).max(1_000_000),
  /** The copy this change was made on top of. Missing for the first one. */
  version: z.string().min(1).max(200).optional(),
})

/** Sent as a header, because addresses end up in logs. */
function familyIdOf(request: Request) {
  return familyId.parse(request.headers.get('authorization')?.replace(/^Bearer /, ''))
}

async function loadFamily(_: URL, request: Request) {
  return { saved: (await readFamily(familyIdOf(request))) ?? null }
}

async function saveFamily(_: URL, request: Request) {
  const id = familyIdOf(request)
  const { data, version } = familyBody.parse(await request.json())
  limitWrites(request.headers.get('x-real-ip') ?? 'local', Date.now())
  return { version: await writeFamily(id, data, version) }
}

async function forgetFamily(_: URL, request: Request) {
  await removeFamily(familyIdOf(request))
  return { saved: null }
}

type Route = { run: (url: URL, request: Request) => Promise<unknown>; cache?: string | ((url: URL) => string) }

const routes: Record<string, Route> = {
  'GET /v1/companies': { run: companies, cache: 'public, s-maxage=120, stale-while-revalidate=60' },
  'GET /v1/chart': {
    run: chart,
    cache: (url) => `public, s-maxage=${chartMaxAge(Number(url.searchParams.get('days')))}, stale-while-revalidate=600`,
  },
  'GET /v1/status': { run: status },
  'GET /v1/family': { run: loadFamily },
  'PUT /v1/family': { run: saveFamily },
  'DELETE /v1/family': { run: forgetFamily },
  'GET /v1/region': { run: async (_, request) => ({ canBuy: canBuyFrom(request.headers) }) },
  // Only the quote is blocked. A purchase that is already signed has to be able to finish.
  'POST /v1/quote': {
    run: async (_, request) => {
      requireRegion(request.headers)
      return quote(await request.json())
    },
  },
  'POST /v1/execute': { run: async (_, request) => runExecute(await request.json()) },
}

function json(body: unknown, status: number, cache = 'no-store') {
  return Response.json(body, { status, headers: { 'cache-control': cache } })
}

export async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url)
  // Vercel passes the original path in `path` when it rewrites to the function.
  const path = url.searchParams.get('path') ?? url.pathname
  url.searchParams.delete('path')
  const route = routes[`${request.method} ${path}`]
  if (!route) return json({ error: { code: 'not_found', message: 'Not found' } }, 404)
  try {
    const body = await route.run(url, request)
    return json(body, 200, typeof route.cache === 'function' ? route.cache(url) : route.cache)
  } catch (error) {
    if (error instanceof AppError) return json({ error: { code: error.code, message: error.message } }, error.status)
    if (error instanceof z.ZodError || error instanceof SyntaxError) {
      return json({ error: { code: 'bad_request', message: 'The request is not valid.' } }, 400)
    }
    console.error(path, error)
    return json({ error: { code: 'internal', message: 'Something went wrong. Try again.' } }, 500)
  }
}
