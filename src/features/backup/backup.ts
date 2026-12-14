import { useStore } from '@nanostores/react'
import { getRandomBytes } from 'expo-crypto'
import { atom } from 'nanostores'

import { family } from '@/features/family/family-store'
import { api } from '@/features/market/api'
import { storage } from '@/features/shell/data-access/storage'
import { createSync, isConflict, type Vault } from './sync'

const KEY = 'vault'

function load(): Vault | undefined {
  const saved = storage.getString(KEY)
  return saved ? (JSON.parse(saved) as Vault) : undefined
}

const $vault = atom(load())
/** Why the newest change is not saved yet. */
const $problem = atom<'conflict' | 'offline' | undefined>()

const sync = createSync({
  family,
  random: getRandomBytes,
  remote: { load: api.loadFamily, remove: api.removeFamily, save: api.saveFamily },
  vault: {
    get: () => $vault.get(),
    set(vault) {
      if (vault) storage.set(KEY, JSON.stringify(vault))
      else storage.remove(KEY)
      $vault.set(vault)
    },
  },
})

/** Remembers how a save went, so the parent can see it. */
async function watch(task: Promise<void>) {
  try {
    await task
    $problem.set(undefined)
  } catch (error) {
    $problem.set(isConflict(error) ? 'conflict' : 'offline')
    throw error
  }
}

export const backup = {
  open: sync.open,
  reopen: sync.reopen,
  keepPhone: (...args: Parameters<typeof sync.keepPhone>) => watch(sync.keepPhone(...args)),
  keepSaved: (...args: Parameters<typeof sync.keepSaved>) => watch(sync.keepSaved(...args)),
  forget: () => watch(sync.forget()),
  confirm: () => watch(sync.confirm()),
  /** Runs by itself after every change, so a problem is shown in Settings and never as an interruption. */
  async autoSave() {
    if ($problem.get() === 'conflict') return
    await watch(sync.save()).catch(() => undefined)
  },
}

export const useVault = () => useStore($vault)
export const useBackupProblem = () => useStore($problem)
