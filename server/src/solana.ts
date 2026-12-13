import { COMPANIES, TOKEN_DECIMALS } from './catalog.js'
import { createCache, fetchJson } from './http.js'

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const { result, error } = await fetchJson<{ result: T; error?: { message: string } }>(
    'Solana',
    process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    },
  )
  if (error) throw new Error(error.message)
  return result
}

export type ScaledAmountState = {
  multiplier: string
  newMultiplier: string
  newMultiplierEffectiveTimestamp: number
}

/**
 * xStocks record splits and dividends as a multiplier on the token instead of changing balances.
 * Netflix is at 10 after its split, so a raw balance is worth ten times what its decimals suggest.
 */
export function currentMultiplier(state: ScaledAmountState | undefined, nowMs: number): number {
  if (!state) return 1
  const isNewActive = nowMs / 1000 >= state.newMultiplierEffectiveTimestamp
  return Number(isNewActive ? state.newMultiplier : state.multiplier)
}

/** Shares held, as CoinGecko prices them. */
export function toShares(rawAmount: string, multiplier: number): number {
  return (Number(rawAmount) / 10 ** TOKEN_DECIMALS) * multiplier
}

type MintAccount = {
  data: { parsed: { info: { decimals: number; extensions?: { extension: string; state: unknown }[] } } }
} | null

const multiplierCache = createCache<Map<string, number>>(10 * 60_000)

export function getMultipliers(): Promise<Map<string, number>> {
  return multiplierCache('all', async () => {
    const { value } = await rpc<{ value: MintAccount[] }>('getMultipleAccounts', [
      COMPANIES.map((company) => company.mint),
      { encoding: 'jsonParsed' },
    ])
    return new Map(
      COMPANIES.map((company, i): [string, number] => {
        const info = value[i]?.data.parsed.info
        if (!info || info.decimals !== TOKEN_DECIMALS) throw new Error(`Unexpected token data for ${company.id}`)
        const scaled = info.extensions?.find((item) => item.extension === 'scaledUiAmountConfig')
        return [company.id, currentMultiplier(scaled?.state as ScaledAmountState | undefined, Date.now())]
      }),
    )
  })
}

type TokenBalance = { mint: string; owner?: string; uiTokenAmount: { amount: string } }
type ParsedTransaction = {
  transaction: { signatures: string[] }
  meta: { err: unknown; preTokenBalances?: TokenBalance[]; postTokenBalances?: TokenBalance[] } | null
} | null

export type TransactionOutcome =
  { status: 'pending' } | { status: 'failed' } | { status: 'done'; rawAmount: string; transactionId: string }

/** What a transaction really delivered, read from the chain and not from a quote. */
export function readOutcome(transaction: ParsedTransaction, wallet: string, mint: string): TransactionOutcome {
  if (!transaction?.meta) return { status: 'pending' }
  if (transaction.meta.err) return { status: 'failed' }
  const total = (balances: TokenBalance[] = []) =>
    balances
      .filter((balance) => balance.owner === wallet && balance.mint === mint)
      .reduce((sum, balance) => sum + BigInt(balance.uiTokenAmount.amount), 0n)
  const received = total(transaction.meta.postTokenBalances) - total(transaction.meta.preTokenBalances)
  return received > 0n
    ? { status: 'done', rawAmount: received.toString(), transactionId: transaction.transaction.signatures[0]! }
    : { status: 'failed' }
}

function getTransaction(transactionId: string): Promise<ParsedTransaction> {
  return rpc<ParsedTransaction>('getTransaction', [
    transactionId,
    { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 },
  ])
}

export async function getOutcome(transactionId: string, wallet: string, mint: string): Promise<TransactionOutcome> {
  return readOutcome(await getTransaction(transactionId), wallet, mint)
}

/** A purchase lands within minutes. The rest allows for a phone with the wrong time. */
const WINDOW_MS = 60 * 60_000
const HISTORY_LIMIT = 1_000

/**
 * Find a purchase by the family wallet's own signature. When Jupiter pays the fee it signs first, so
 * that signature is not the transaction id and the wallet's transactions from that time are searched.
 *
 * "pending" lets the app pay again later, so anything that could hide a purchase is an error instead.
 */
export async function findOutcome(
  signature: string,
  wallet: string,
  mint: string,
  startedAt: number,
): Promise<TransactionOutcome> {
  const direct = await getTransaction(signature)
  if (direct) return readOutcome(direct, wallet, mint)
  const history = await rpc<{ signature: string; blockTime: number | null }[]>('getSignaturesForAddress', [
    wallet,
    { commitment: 'confirmed', limit: HISTORY_LIMIT },
  ])
  const oldest = history[history.length - 1]?.blockTime
  if (history.length === HISTORY_LIMIT && (!oldest || oldest * 1000 > startedAt - WINDOW_MS)) {
    throw new Error('The wallet has too many transactions to search')
  }
  for (const item of history) {
    if (item.blockTime && Math.abs(item.blockTime * 1000 - startedAt) > WINDOW_MS) continue
    const transaction = await getTransaction(item.signature)
    if (!transaction) throw new Error(`Solana listed ${item.signature} but did not return it`)
    if (transaction.transaction.signatures.includes(signature)) return readOutcome(transaction, wallet, mint)
  }
  return { status: 'pending' }
}
