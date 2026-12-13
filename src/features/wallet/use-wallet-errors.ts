import { useToast } from 'heroui-native/toast'

import { formatError } from '@/features/wallet/util/format-error'
import { isShownBySeeker } from './seeker'

/** Closing the wallet without approving is a choice, so it shows nothing. */
export function isCancelled(error: unknown): boolean {
  const text =
    error && typeof error === 'object' && 'code' in error ? `${error.code} ${formatError(error)}` : formatError(error)
  return /ERROR_ASSOCIATION_CANCELLED|CancellationException|cancell?ed by user|declined|not signed|rejected/i.test(text)
}

export function useWalletErrors() {
  const { toast } = useToast()
  return (error: unknown) => {
    if (isCancelled(error) || isShownBySeeker(error)) return
    const noWallet = /ERROR_WALLET_NOT_FOUND|no installed wallet/i.test(`${formatError(error)} ${codeOf(error)}`)
    toast.show({
      description: noWallet ? 'Install a Solana wallet on this phone, then try again.' : formatError(error),
      label: noWallet ? 'No wallet found' : 'That did not work',
      variant: 'danger',
    })
  }
}

function codeOf(error: unknown) {
  return error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
}
