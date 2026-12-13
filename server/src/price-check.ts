import { toShares } from './solana.js'

export const MAX_LOSS = 0.03
/** The most a price may move between approval and purchase. */
export const MAX_SLIPPAGE_BPS = 200
export const MAX_PRICE_AGE_MS = 60 * 60_000

export type PriceCheck =
  { ok: true; valueUsd: number } | { ok: false; reason: 'too_expensive' | 'stale_price'; valueUsd: number }

/** Would this buy hand over close to what was paid, at the price CoinGecko reports? */
export function checkPrice(input: {
  usd: number
  rawAmount: string
  slippageBps: number
  /** A network fee taken out of the purchase. It is a cost, but not a bad price. */
  includedFeeUsd: number
  multiplier: number
  priceUsd: number
  priceUpdatedAt: number
  now: number
}): PriceCheck {
  const valueUsd = toShares(input.rawAmount, input.multiplier) * input.priceUsd
  if (input.now - input.priceUpdatedAt > MAX_PRICE_AGE_MS) return { ok: false, reason: 'stale_price', valueUsd }
  const isBadPrice = valueUsd + input.includedFeeUsd < input.usd * (1 - MAX_LOSS)
  if (isBadPrice || input.slippageBps > MAX_SLIPPAGE_BPS) return { ok: false, reason: 'too_expensive', valueUsd }
  return { ok: true, valueUsd }
}
