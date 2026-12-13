import { USDC_DECIMALS, USDC_MINT } from './catalog.js'
import { fetchJson } from './http.js'

const BASE = 'https://api.jup.ag/swap/v2'

function headers(): Record<string, string> {
  const key = process.env.JUPITER_API_KEY
  return key ? { 'x-api-key': key } : {}
}

export type Order = {
  outAmount: string
  slippageBps: number
  /** Jupiter pays the network fee and takes it from the purchase. Happens when a wallet has no SOL. */
  gasless: boolean
  transaction: string | null
  requestId: string
  rentFeeLamports: number
  signatureFeeLamports: number
  prioritizationFeeLamports: number
  errorMessage?: string
}

export function usdToUsdcRaw(usd: number): string {
  return String(Math.round(usd * 10 ** USDC_DECIMALS))
}

/**
 * Market-maker routes are excluded because their quotes expire within seconds, and a parent needs
 * time to read the wallet's approval screen.
 */
export function getOrder(mint: string, usd: number, taker?: string): Promise<Order> {
  const params = new URLSearchParams({
    inputMint: USDC_MINT,
    outputMint: mint,
    amount: usdToUsdcRaw(usd),
    excludeRouters: 'jupiterz',
    ...(taker ? { taker } : {}),
  })
  return fetchJson<Order>('Jupiter', `${BASE}/order?${params}`, { headers: headers() })
}

export type ExecuteResult = { status: 'Success' | 'Failed'; signature?: string; error?: string }

export function execute(signedTransaction: string, requestId: string): Promise<ExecuteResult> {
  return fetchJson<ExecuteResult>('Jupiter', `${BASE}/execute`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers() },
    body: JSON.stringify({ signedTransaction, requestId }),
  })
}
