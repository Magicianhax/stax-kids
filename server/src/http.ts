import { AppError } from './errors.js'

const TIMEOUT_MS = 10_000
const RETRY_DELAYS_MS = [1_000, 2_500]

/** Fetch JSON with a timeout. Retries only when the service says it is busy. */
export async function fetchJson<T>(service: string, url: string, init: RequestInit = {}): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    let response: Response
    try {
      response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
    } catch {
      throw new AppError('upstream_unreachable', `${service} did not answer. Try again.`, 502)
    }
    const delay = RETRY_DELAYS_MS[attempt]
    if (response.status === 429 && delay !== undefined) {
      await new Promise((resolve) => setTimeout(resolve, delay))
      continue
    }
    const body = (await response.json().catch(() => undefined)) as
      (T & { error?: unknown; errorMessage?: unknown }) | undefined
    if (!response.ok || body === undefined) {
      const detail = [body?.errorMessage, body?.error].find((value) => typeof value === 'string')
      throw new AppError('upstream_error', `${service}: ${detail ?? `error ${response.status}`}`, 502)
    }
    return body
  }
}

/** Keep one value per key for `ttlMs`, and share a request that is already running. */
export function createCache<T>(ttlMs: number) {
  const entries = new Map<string, { at: number; value: Promise<T> }>()
  return (key: string, load: () => Promise<T>): Promise<T> => {
    const hit = entries.get(key)
    if (hit && Date.now() - hit.at < ttlMs) return hit.value
    const value = load()
    entries.set(key, { at: Date.now(), value })
    value.catch(() => {
      if (entries.get(key)?.value === value) entries.delete(key)
    })
    return value
  }
}
