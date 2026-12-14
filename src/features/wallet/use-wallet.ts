import { type Address, address, getTransactionDecoder, getTransactionEncoder, type Transaction } from '@solana/kit'
import type { StoredAuthorization } from '@solana-mobile/seeker-connect-react-native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { inBatches } from './in-batches'
import { getSeeker } from './seeker'

/** Used when a wallet does not say how many transactions it signs at once. */
const DEFAULT_BATCH = 10
const AUTHORIZATION = ['seeker-authorization']

export type Wallet = {
  address: Address | undefined
  /** The phone has a certified Seeker wallet, so Seeker Connect is used. */
  isSeeker: boolean
  /** False until it is known which of the two to use. */
  isReady: boolean
  connect: () => Promise<void>
  disconnect: () => Promise<void>
  /** Returns the signature, or the message followed by the signature. Wallets differ. */
  signMessage: (message: Uint8Array) => Promise<Uint8Array>
  /** Serialized transactions in, signed ones out, in the same order. */
  signTransactions: (transactions: Uint8Array[]) => Promise<Uint8Array[]>
}

/**
 * The family wallet. A Seeker uses Seeker Connect, which opens its built-in wallet directly. Every
 * other Android phone uses Mobile Wallet Adapter, which works with any Solana wallet app.
 */
export function useWallet(): Wallet {
  const queryClient = useQueryClient()
  const mobile = useMobileWallet()
  const { data: isSeeker = false, isPending } = useQuery({
    queryFn: async () => (await (await getSeeker()).walletAvailability()) === 'certified',
    queryKey: ['is-seeker'],
    retry: false,
    staleTime: Infinity,
  })
  const { data: authorization, isPending: isRestoring } = useQuery({
    enabled: isSeeker,
    queryFn: async () => (await getSeeker()).restore(),
    queryKey: AUTHORIZATION,
    staleTime: Infinity,
  })
  const setAuthorization = (value: StoredAuthorization | null) => {
    queryClient.setQueryData(AUTHORIZATION, value)
  }

  if (isSeeker) {
    const owner = authorization?.accounts[0]?.address
    return {
      address: owner ? address(owner) : undefined,
      isReady: !isRestoring,
      isSeeker,
      connect: async () => setAuthorization(await (await getSeeker()).connect()),
      disconnect: async () => {
        await (await getSeeker()).disconnect()
        setAuthorization(null)
      },
      signMessage: async (message) => {
        if (!owner) throw new Error('Connect your wallet first.')
        return (await (await getSeeker()).signMessages([owner], [message]))[0]
      },
      signTransactions: async (transactions) => {
        const client = await getSeeker()
        const limit = authorization?.capabilities.maxTransactionsPerRequest ?? DEFAULT_BATCH
        return inBatches(transactions, limit, (batch) => client.signTransactions(batch))
      },
    }
  }

  return {
    address: mobile.account?.address,
    isReady: !isPending,
    isSeeker,
    connect: async () => void (await mobile.connect()),
    disconnect: mobile.disconnect,
    signMessage: (message) => mobile.signMessages(message),
    signTransactions: (transactions) =>
      inBatches(transactions, DEFAULT_BATCH, async (batch) => {
        const decoder = getTransactionDecoder()
        const encoder = getTransactionEncoder()
        const signed = await mobile.signTransactions(batch.map((bytes) => decoder.decode(bytes) as Transaction))
        return signed.map((transaction) => new Uint8Array(encoder.encode(transaction)))
      }),
  }
}
