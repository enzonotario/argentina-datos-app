/**
 * Build-time fetch helpers: memoize identical service calls, soft-fail on
 * timeout/errors, and cap concurrency across the prerender pass.
 */

const DEFAULT_TIMEOUT_MS = 20_000
const DEFAULT_CONCURRENCY = 6
const DEFAULT_RETRIES = 1

type CacheEntry<T> = { promise: Promise<T | null> }

const cache = new Map<string, CacheEntry<unknown>>()

let active = 0
const waitQueue: Array<() => void> = []

function acquireSlot(): Promise<void> {
  if (active < DEFAULT_CONCURRENCY) {
    active += 1
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    waitQueue.push(() => {
      active += 1
      resolve()
    })
  })
}

function releaseSlot() {
  active -= 1
  const next = waitQueue.shift()
  if (next) next()
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout after ${ms}ms`)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (err: unknown) => {
        clearTimeout(timer)
        reject(err)
      },
    )
  })
}

/**
 * Memoize `fn` by `key`. Failures resolve to `null` so the build never aborts.
 * Concurrent callers for the same key share one in-flight promise.
 */
export function memoFetch<T>(
  key: string,
  fn: () => Promise<T>,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<T | null> {
  const hit = cache.get(key) as CacheEntry<T> | undefined
  if (hit) return hit.promise

  const promise = (async (): Promise<T | null> => {
    await acquireSlot()
    try {
      let lastError: unknown
      for (let attempt = 0; attempt <= DEFAULT_RETRIES; attempt++) {
        try {
          return await withTimeout(fn(), timeoutMs)
        } catch (err) {
          lastError = err
        }
      }
      const raw = lastError instanceof Error ? lastError.message : String(lastError)
      const message = raw.length > 180 ? `${raw.slice(0, 180)}…` : raw
      console.warn(`[og] skip ${key}: ${message}`)
      return null
    } finally {
      releaseSlot()
    }
  })()

  cache.set(key, { promise })
  return promise
}

/** Clear memo cache (tests / repeated prerender in the same process). */
export function clearOgFetchCache() {
  cache.clear()
}
