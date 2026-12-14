/** Client for `server/`. The app never talks to CoinGecko or Jupiter itself, so it holds no keys. */

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787'

export type Company = {
  id: string
  name: string
  ticker: string
  about: string
  image: string
  priceUsd: number
  change24h: number | null
  multiplier: number
}

export type CompaniesResponse = { currency: string; rate: number; companies: Company[] }
export type Quote = {
  companyId: string
  usd: number
  valueUsd: number
  feeUsd: number
  requestId: string
  transaction: string
}
export type Outcome =
  { status: 'pending' } | { status: 'failed' } | { status: 'done'; rawAmount: string; transactionId: string }

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; secret?: string }

async function request<T>(path: string, body?: unknown, options: Options = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BASE}${path}`, {
      method: options.method ?? (body ? 'POST' : 'GET'),
      headers: {
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(options.secret ? { authorization: `Bearer ${options.secret}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('offline', 'No connection. Check the internet and try again.')
  }
  const data = await response.json().catch(() => undefined)
  if (!response.ok || data === undefined) {
    throw new ApiError(data?.error?.code ?? 'internal', data?.error?.message ?? 'Something went wrong. Try again.')
  }
  return data as T
}

const query = (params: Record<string, string>) => new URLSearchParams(params).toString()

type SavedFamily = { data: string; version: string }

export const api = {
  companies: (currency: string) => request<CompaniesResponse>(`/v1/companies?${query({ currency })}`),
  chart: (id: string, days: number) =>
    request<{ prices: [number, number][] }>(`/v1/chart?${query({ id, days: String(days) })}`),
  region: () => request<{ canBuy: boolean }>('/v1/region'),
  quote: (input: { companyId: string; usd: number; wallet: string }) => request<Quote>('/v1/quote', input),
  execute: (input: { companyId: string; wallet: string; requestId: string; signedTransaction: string }) =>
    request<Outcome>('/v1/execute', input),
  status: ({ startedAt, ...input }: { companyId: string; wallet: string; signature: string; startedAt: number }) =>
    request<Outcome>(`/v1/status?${query({ ...input, startedAt: String(startedAt) })}`),
  loadFamily: async (secret: string) =>
    (await request<{ saved: SavedFamily | null }>('/v1/family', undefined, { secret })).saved ?? undefined,
  saveFamily: async (secret: string, data: string, version: string | undefined) =>
    (await request<{ version: string }>('/v1/family', { data, version }, { method: 'PUT', secret })).version,
  removeFamily: async (secret: string) => void (await request('/v1/family', undefined, { method: 'DELETE', secret })),
}
