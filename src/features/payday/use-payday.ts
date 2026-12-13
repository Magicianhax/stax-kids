import {
  type Address,
  getBase58Decoder,
  getBase64EncodedWireTransaction,
  getBase64Encoder,
  getTransactionDecoder,
  type Transaction,
} from '@solana/kit'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import type { Leg, Price } from '@/features/family/family'
import { family, useFamily } from '@/features/family/family-store'
import { api, type Quote } from '@/features/market/api'
import { formatMoney } from '@/features/market/money'

/** Long after a Solana transaction can still land, so a missing one is known to be dead. */
const EXPIRED_AFTER_MS = 4 * 60_000

function decode(quote: Quote, wallet: string): Transaction {
  const transaction = getTransactionDecoder().decode(getBase64Encoder().encode(quote.transaction))
  if (!(wallet in transaction.signatures)) throw new Error('This purchase was not made for your wallet.')
  return transaction as Transaction
}

/** Jupiter may sign too, to pay the fee, so this reads the family wallet's signature and no other. */
function ownSignature(transaction: Transaction, wallet: string): string {
  const bytes = transaction.signatures[wallet as Address]
  if (!bytes) throw new Error('The wallet did not sign this payday.')
  return getBase58Decoder().decode(bytes)
}

/** Prices every purchase first. Nothing is signed or bought here. */
export function useQuotes(legs: Leg[], wallet: string | undefined) {
  const ready = legs.filter((leg) => leg.ready)
  return useQuery({
    enabled: Boolean(wallet) && ready.length > 0,
    queryFn: async () => {
      const quotes: Quote[] = []
      for (const leg of ready) {
        quotes.push(await api.quote({ companyId: leg.companyId, usd: leg.usd, wallet: wallet! }))
      }
      return quotes
    },
    queryKey: ['quotes', wallet, ready.map((leg) => `${leg.companyId}:${leg.usd}`)],
    refetchInterval: 30_000,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  })
}

export function usePayday() {
  const { account, signTransactions } = useMobileWallet()

  return useMutation({
    mutationFn: async ({ legs, quotes }: { legs: Leg[]; quotes: Quote[] }) => {
      if (!account) throw new Error('Connect your wallet first.')
      const wallet = account.address as string

      const signed = await signTransactions(quotes.map((quote) => decode(quote, wallet)))

      const purchases = quotes.map((quote, i) => ({
        companyId: quote.companyId,
        requestId: quote.requestId,
        signature: ownSignature(signed[i], wallet),
        signedTransaction: getBase64EncodedWireTransaction(signed[i]) as string,
        usd: quote.usd,
      }))

      // Saved before sending: if the app closes now, the result is looked up and never paid twice.
      const startedAt = Date.now()
      family.startPurchases(
        purchases.map(({ companyId, signature, usd }) => ({
          companyId,
          signature,
          usd,
          wallet,
          startedAt,
          choreIds: legs.find((leg) => leg.companyId === companyId)!.choreIds,
        })),
      )

      for (const { companyId, requestId, signature, signedTransaction } of purchases) {
        // An error here does not prove nothing was bought. `useSettlePurchases` finds out.
        const result = await api.execute({ companyId, wallet, requestId, signedTransaction }).catch(() => undefined)
        if (result?.status === 'done') family.settle(signature, result)
      }
    },
  })
}

/** Looks up every unfinished purchase until the chain gives a final answer. */
export function useSettlePurchases() {
  const { purchases } = useFamily()
  useQuery({
    enabled: purchases.length > 0,
    queryFn: async () => {
      for (const { companyId, signature, startedAt, wallet } of family.get().purchases) {
        const askedAt = Date.now()
        const result = await api.status({ companyId, signature, wallet })
        if (result.status === 'done') family.settle(signature, result)
        else if (result.status === 'failed' || askedAt - startedAt > EXPIRED_AFTER_MS) family.release(signature)
      }
      return Date.now()
    },
    queryKey: ['settle', purchases.map((purchase) => purchase.signature)],
    refetchInterval: 5_000,
  })
}

/** A full payday with nothing bought: the wallet signs a receipt, and real prices fill the jar. */
export function usePracticePayday() {
  const { account, signMessages } = useMobileWallet()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ legs, prices }: { legs: Leg[]; prices: (Price & { name: string })[] }) => {
      if (!account) throw new Error('Connect your wallet first.')
      const ready = legs.filter((leg) => leg.ready)
      const lines = ready.map((leg) => {
        const name = prices.find((price) => price.id === leg.companyId)?.name ?? leg.companyId
        return `${name}: ${formatMoney(leg.usd, 'usd')}`
      })
      const receipt = ['Stax Kids practice payday', 'No money moves.', '', ...lines].join('\n')
      await signMessages(new TextEncoder().encode(receipt))
      family.payPractice(ready, prices)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['companies'] }),
  })
}
