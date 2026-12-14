import { BlobPreconditionFailedError, del, get, put } from '@vercel/blob'
import { createHash } from 'node:crypto'

import { AppError } from './errors.js'

/**
 * Saved families. The app locks the data before sending it, and finds it again with a secret id that
 * only the family wallet can recreate. This server never sees a name, a chore or a wallet address.
 */
export type Saved = { data: string; version: string }

type Store = {
  read: (path: string) => Promise<Saved | undefined>
  /** Writes only on top of `version`, or only a new file without one. Undefined means it lost. */
  write: (path: string, data: string, version: string | undefined) => Promise<string | undefined>
  remove: (path: string) => Promise<void>
}

/** A compressed read marks the same version as weak, and a weak one never matches when writing. */
export const strongVersion = (etag: string) => etag.replace(/^W\//, '')

const blobs: Store = {
  async read(path) {
    // Without the cache, because an old copy could bring back a chore that is already paid.
    const result = await get(path, { access: 'private', useCache: false })
    if (!result?.stream) return undefined
    return { data: await new Response(result.stream).text(), version: strongVersion(result.blob.etag) }
  },
  async write(path, data, version) {
    try {
      const { etag } = await put(path, data, {
        access: 'private',
        allowOverwrite: version !== undefined,
        contentType: 'text/plain',
        ifMatch: version,
      })
      return etag
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return undefined
      // There is no special error for a file that is already there, or for one that has been deleted.
      const current = await blobs.read(path)
      if (current?.version !== version) return undefined
      throw error
    }
  },
  remove: (path) => del(path),
}

/** For tests and local work, so neither needs a real store. */
function createMemoryStore(): Store {
  const files = new Map<string, Saved>()
  let count = 0
  return {
    read: async (path) => files.get(path),
    async write(path, data, version) {
      if (files.get(path)?.version !== version) return undefined
      const next = `"${++count}"`
      files.set(path, { data, version: next })
      return next
    },
    remove: async (path) => void files.delete(path),
  }
}

const store = process.env.VERCEL || process.env.BLOB_READ_WRITE_TOKEN ? blobs : createMemoryStore()

/** The id opens the file, so only its hash is ever written down. */
const pathOf = (id: string) => `families/${createHash('sha256').update(id).digest('hex')}`

export const readFamily = (id: string) => store.read(pathOf(id))
export const removeFamily = (id: string) => store.remove(pathOf(id))

export async function writeFamily(id: string, data: string, version: string | undefined): Promise<string> {
  const next = await store.write(pathOf(id), data, version && strongVersion(version))
  if (!next) throw new AppError('conflict', 'This family was changed on another phone.', 409)
  return next
}

const WINDOW_MS = 60_000
const MAX_WRITES = 30
const writes = new Map<string, number[]>()

/** Slows down one caller that would use up the store for everybody. Counted per running server. */
export function limitWrites(caller: string, now: number) {
  const recent = (writes.get(caller) ?? []).filter((at) => now - at < WINDOW_MS)
  if (recent.length >= MAX_WRITES)
    throw new AppError('too_many', 'Too many changes at once. Try again in a minute.', 429)
  if (writes.size > 5_000) writes.clear()
  writes.set(caller, [...recent, now])
}
