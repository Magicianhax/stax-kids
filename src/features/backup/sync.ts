import type { Family } from '../family/family'
import { digestOf, type Keys, lock, openVault, unlock } from './vault'

export type Vault = Keys & {
  wallet: string
  /** The saved copy this phone last agreed with. */
  version?: string
  digest?: string
  /** Sent, but the answer never came. */
  sending?: string
}

export type Opened = Keys & { wallet: string; version?: string; family?: Family }

type Saved = { data: string; version: string }

export type SyncParts = {
  remote: {
    load: (id: string) => Promise<Saved | undefined>
    /** Throws an error with the code "conflict" when `version` is no longer the newest. */
    save: (id: string, data: string, version: string | undefined) => Promise<string>
    remove: (id: string) => Promise<void>
  }
  random: (count: number) => Uint8Array
  family: { get: () => Family; replace: (family: Family) => void }
  vault: { get: () => Vault | undefined; set: (vault: Vault | undefined) => void }
}

/** What is saved. Photos never leave the phone, and each phone remembers its own open child. */
export function toText(family: Family): string {
  const chores = family.chores.map((chore) => ({ ...chore, photoUri: undefined }))
  return JSON.stringify({ ...family, activeChildId: undefined, chores })
}

export const isConflict = (error: unknown) =>
  Boolean(error && typeof error === 'object' && 'code' in error && error.code === 'conflict')

/** Keeps one saved copy of the family in step with this phone. It never writes over a newer copy. */
export function createSync({ family, random, remote, vault }: SyncParts) {
  let last: Promise<unknown> = Promise.resolve()
  /** One thing at a time, so two saves cannot overtake each other. */
  function inOrder<T>(task: () => Promise<T>): Promise<T> {
    const next = last.then(task, task)
    last = next.catch(() => undefined)
    return next
  }

  async function write(always: boolean) {
    const current = vault.get()
    if (!current || !family.get().children.length) return
    const text = toText(family.get())
    const digest = digestOf(text)
    if (!always && digest === current.digest) return
    const data = lock(text, current.key, random)
    vault.set({ ...current, sending: digest })
    const version = await remote.save(current.id, data, current.version).catch(async (error: unknown) => {
      if (!isConflict(error)) throw error
      // The newer copy can be this phone's own, when the connection dropped before the answer.
      const saved = await remote.load(current.id)
      const isOwn = saved && current.sending && digestOf(unlock(saved.data, current.key)) === current.sending
      if (isOwn) return remote.save(current.id, data, saved.version)
      vault.set(current)
      throw error
    })
    vault.set({ ...current, digest, sending: undefined, version })
  }

  async function load(wallet: string, { id, key }: Keys): Promise<Opened> {
    const saved = await remote.load(id)
    if (!saved) return { id, key, wallet }
    return { family: JSON.parse(unlock(saved.data, key)) as Family, id, key, version: saved.version, wallet }
  }

  return {
    /** Looks at what a wallet has saved. Changes nothing. */
    open: (wallet: string, signed: Uint8Array) => load(wallet, openVault(wallet, signed)),
    /** Looks again at the copy this phone is already using. */
    reopen() {
      const current = vault.get()
      if (!current) throw new Error('Nothing is saved yet.')
      return load(current.wallet, current)
    },

    keepPhone: ({ id, key, version, wallet }: Opened) =>
      inOrder(async () => {
        const old = vault.get()
        vault.set({ id, key, version, wallet })
        await write(true)
        // An old copy under another wallet would go out of date and could ask to pay a chore again.
        if (old && old.id !== id) await remote.remove(old.id).catch(() => undefined)
      }),
    keepSaved: ({ family: saved, id, key, version, wallet }: Opened) =>
      inOrder(async () => {
        if (!saved) throw new Error('Nothing is saved with this wallet.')
        if (family.get().purchases.length) throw new Error('Wait until the last payday is finished.')
        family.replace(saved)
        vault.set({ digest: digestOf(toText(family.get())), id, key, version, wallet })
      }),

    /** Saves if something changed. */
    save: () => inOrder(() => write(false)),
    /** Saves no matter what, which also proves that no other phone has a newer copy. */
    confirm: () => inOrder(() => write(true)),
    forget: () =>
      inOrder(async () => {
        const current = vault.get()
        if (!current) return
        await remote.remove(current.id)
        vault.set(undefined)
      }),
  }
}
