import { ed25519 } from '@noble/curves/ed25519.js'
import { getBase58Decoder } from '@solana/kit'
import { beforeEach, describe, expect, it } from 'vitest'

import { addChild, addChore, emptyFamily, type Family } from '../family/family'
import { createSync, type Vault } from './sync'
import { lock, MESSAGE, openVault, unlock } from './vault'

const random = (count: number) => crypto.getRandomValues(new Uint8Array(count))
const message = new TextEncoder().encode(MESSAGE)

function createWallet() {
  const { publicKey, secretKey } = ed25519.keygen()
  return { address: getBase58Decoder().decode(publicKey), sign: () => ed25519.sign(message, secretKey) }
}

const chore = (id: string) => ({ amount: 1, childId: 'kid', createdAt: 0, id, repeats: false, title: 'Bed' })
const zara = addChild(emptyFamily, { id: 'kid', name: 'Zara' })

/** A server that behaves like the real one, and can lose an answer after saving. */
function createServer() {
  const files = new Map<string, { data: string; version: string }>()
  let count = 0
  const server = {
    files,
    loseAnswer: false,
    load: async (id: string) => files.get(id),
    async save(id: string, data: string, version: string | undefined) {
      if (files.get(id)?.version !== version) throw Object.assign(new Error('Changed'), { code: 'conflict' })
      files.set(id, { data, version: String(++count) })
      if (server.loseAnswer) throw Object.assign(new Error('No connection'), { code: 'offline' })
      return String(count)
    },
    remove: async (id: string) => void files.delete(id),
  }
  return server
}

function createPhone(remote: ReturnType<typeof createServer>, start: Family = emptyFamily) {
  const phone = { family: start, vault: undefined as Vault | undefined }
  const sync = createSync({
    family: { get: () => phone.family, replace: (next) => (phone.family = next) },
    random,
    remote,
    vault: { get: () => phone.vault, set: (next) => (phone.vault = next) },
  })
  return { phone, sync }
}

describe('vault', () => {
  it('opens the same copy from the signature alone or after the message', () => {
    const wallet = createWallet()
    const signature = wallet.sign()
    const keys = openVault(wallet.address, signature)
    expect(openVault(wallet.address, new Uint8Array([...message, ...signature]))).toEqual(keys)
    expect(keys.id).not.toBe(keys.key)
    expect(() => openVault(createWallet().address, signature)).toThrow('cannot save')
  })

  it('hides the family, and notices when someone changes it', () => {
    const { key } = openVault(...(({ address, sign }) => [address, sign()] as const)(createWallet()))
    const data = lock('Zara 🦄', key, random)
    expect(unlock(data, key)).toBe('Zara 🦄')
    expect(atob(data)).not.toContain('Zara')
    const broken = `${data.slice(0, 50)}${data[50] === 'A' ? 'B' : 'A'}${data.slice(51)}`
    expect(() => unlock(broken, key)).toThrow()
  })
})

describe('saving a family with a wallet', () => {
  const wallet = createWallet()
  let server: ReturnType<typeof createServer>
  let first: ReturnType<typeof createPhone>
  beforeEach(async () => {
    server = createServer()
    first = createPhone(server, addChore(zara, chore('a')))
    await first.sync.keepPhone(await first.sync.open(wallet.address, wallet.sign()))
  })

  it('comes back on a new phone, without the photo', async () => {
    const [bed] = first.phone.family.chores
    first.phone.family = { ...first.phone.family, chores: [{ ...bed, photoUri: 'file:///a.jpg', status: 'review' }] }
    await first.sync.save()
    const second = createPhone(server)
    await second.sync.keepSaved(await second.sync.open(wallet.address, wallet.sign()))
    expect(second.phone.family.children).toEqual([{ id: 'kid', name: 'Zara' }])
    expect(second.phone.family.chores).toEqual([{ ...bed, status: 'review' }])
  })

  it('shows nothing to another wallet', async () => {
    const other = createWallet()
    expect((await first.sync.open(other.address, other.sign())).family).toBeUndefined()
  })

  it('stops a phone with an old copy before it can pay', async () => {
    const second = createPhone(server)
    await second.sync.keepSaved(await second.sync.open(wallet.address, wallet.sign()))
    first.phone.family = addChore(first.phone.family, chore('b'))
    await first.sync.save()
    // Nothing changed here, so a normal save has nothing to do. Paying has to ask.
    await second.sync.save()
    await expect(second.sync.confirm()).rejects.toMatchObject({ code: 'conflict' })
    await second.sync.keepSaved(await second.sync.reopen())
    await second.sync.confirm()
    expect(second.phone.family.chores).toHaveLength(2)
  })

  it('carries on after an answer got lost', async () => {
    server.loseAnswer = true
    first.phone.family = addChore(first.phone.family, chore('b'))
    await expect(first.sync.save()).rejects.toThrow('No connection')
    server.loseAnswer = false
    first.phone.family = addChore(first.phone.family, chore('c'))
    await first.sync.save()
    expect((await first.sync.reopen()).family?.chores).toHaveLength(3)
  })

  it('leaves no old copy behind when the wallet changes or saving stops', async () => {
    const next = createWallet()
    await first.sync.keepPhone(await first.sync.open(next.address, next.sign()))
    expect(server.files.size).toBe(1)
    await first.sync.forget()
    expect(server.files.size).toBe(0)
    expect(first.phone.vault).toBeUndefined()
  })

  it('never swaps the family in the middle of a payday', async () => {
    const opened = await first.sync.reopen()
    const purchase = { choreIds: ['a'], companyId: 'x', signature: 's', startedAt: 0, usd: 1, wallet: 'w' }
    first.phone.family = { ...first.phone.family, purchases: [purchase] }
    await expect(first.sync.keepSaved(opened)).rejects.toThrow('last payday')
  })
})
