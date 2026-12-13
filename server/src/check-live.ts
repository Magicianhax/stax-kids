/** Quotes every company at small sizes against the live market. No wallet, no money. */
import { COMPANIES } from './catalog.js'
import { getMarkets } from './coingecko.js'
import { getOrder } from './jupiter.js'
import { checkPrice } from './price-check.js'
import { getMultipliers } from './solana.js'

const [markets, multipliers] = await Promise.all([getMarkets(), getMultipliers()])
let failures = 0

for (const company of COMPANIES) {
  for (const usd of [2, 20]) {
    if (!process.env.JUPITER_API_KEY) await new Promise((resolve) => setTimeout(resolve, 2_100))
    const label = `${company.name.padEnd(14)} $${String(usd).padEnd(3)}`
    try {
      const market = markets.get(company.id)
      const multiplier = multipliers.get(company.id)
      if (!market || !multiplier) throw new Error('no CoinGecko price')
      const order = await getOrder(company.mint, usd)
      const result = checkPrice({
        usd,
        rawAmount: order.outAmount,
        slippageBps: order.slippageBps,
        includedFeeUsd: 0,
        multiplier,
        priceUsd: market.priceUsd,
        priceUpdatedAt: market.updatedAt,
        now: Date.now(),
      })
      if (!result.ok) failures++
      console.log(
        label,
        result.ok ? 'ok  ' : `FAIL ${result.reason}`,
        `worth $${result.valueUsd.toFixed(3)}`,
        `x${multiplier}`,
      )
    } catch (error) {
      failures++
      console.log(label, 'FAIL', (error as Error).message)
    }
  }
}

console.log(failures ? `${failures} failed` : 'All companies can be bought')
process.exitCode = failures ? 1 : 0
