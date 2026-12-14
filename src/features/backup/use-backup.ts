import { useMutation } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Alert, AppState } from 'react-native'

import type { Family } from '@/features/family/family'
import { family, useFamily } from '@/features/family/family-store'
import { useWallet } from '@/features/wallet/use-wallet'
import { useWalletErrors } from '@/features/wallet/use-wallet-errors'
import { backup, useBackupProblem, useVault } from './backup'
import type { Opened } from './sync'
import { MESSAGE } from './vault'

const SAVE_AFTER_MS = 2_000
const RETRY_MS = 30_000

/** Saves every change by itself. Runs once, for the whole app. */
export function useAutoSave() {
  const state = useFamily()
  const id = useVault()?.id
  const problem = useBackupProblem()

  useEffect(() => {
    if (!id) return
    const timer = setTimeout(() => void backup.autoSave(), SAVE_AFTER_MS)
    const retry = problem === 'offline' ? setInterval(() => void backup.autoSave(), RETRY_MS) : undefined
    return () => {
      clearTimeout(timer)
      clearInterval(retry)
    }
  }, [id, problem, state])

  useEffect(() => {
    const subscription = AppState.addEventListener('change', () => void backup.autoSave())
    return () => subscription.remove()
  }, [])
}

const namesOf = ({ children }: Family) => children.map((child) => child.name).join(', ')

/** Two families cannot be joined, so a parent picks one. Undefined means they changed their mind. */
function askWhich(saved: Family): Promise<'phone' | 'saved' | undefined> {
  return new Promise((resolve) => {
    Alert.alert(
      'Which family do you want to keep?',
      `Saved: ${namesOf(saved)}\nThis phone: ${namesOf(family.get())}\n\nThe other one is replaced.`,
      [
        { onPress: () => resolve(undefined), style: 'cancel', text: 'Cancel' },
        { onPress: () => resolve('phone'), text: 'This phone' },
        { onPress: () => resolve('saved'), text: 'Saved' },
      ],
      { cancelable: true, onDismiss: () => resolve(undefined) },
    )
  })
}

async function settle(opened: Opened) {
  if (!opened.family) return backup.keepPhone(opened)
  const choice = await askWhich(opened.family)
  if (choice === 'phone') await backup.keepPhone(opened)
  if (choice === 'saved') await backup.keepSaved(opened)
}

/** Everything a parent can do with the saved copy. */
export function useBackup() {
  const { address, signMessage } = useWallet()
  const onError = useWalletErrors()

  async function open() {
    if (!address) throw new Error('Connect your wallet first.')
    return backup.open(address, await signMessage(new TextEncoder().encode(MESSAGE)))
  }

  return {
    /** Starts saving to the connected wallet. */
    start: useMutation({ mutationFn: async () => settle(await open()), onError }),
    /** Brings a family to a phone that has none. False when the wallet has nothing saved. */
    restore: useMutation({
      mutationFn: async () => {
        const opened = await open()
        if (opened.family) await backup.keepSaved(opened)
        return Boolean(opened.family)
      },
      onError,
    }),
    /** After another phone changed the family. */
    resolve: useMutation({ mutationFn: async () => settle(await backup.reopen()), onError }),
    forget: useMutation({ mutationFn: backup.forget, onError }),
  }
}
