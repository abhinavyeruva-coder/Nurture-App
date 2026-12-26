import { createHash } from "node:crypto"

// Per-IP limits for /api/reflect. The leading underscore keeps Vercel from
// serving this file as its own endpoint.
//
// By default counts live in this instance's memory, so a burst spread across
// several serverless instances can get past them. To share counts, set
// UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN; nothing else changes.

export interface RateLimitStore {
  /** Add one to `key` and return the new count. The key expires after `ttlMs`. */
  increment(key: string, ttlMs: number): Promise<number>
}

// A real user makes one or two calls a day. The room above that is for people
// sharing one address, like a school's wifi.
const RULES = [
  { name: "burst", max: 20, windowMs: 10 * 60 * 1000 },
  { name: "day", max: 150, windowMs: 24 * 60 * 60 * 1000 },
]

const MAX_KEYS = 5000

export class MemoryStore implements RateLimitStore {
  private counts = new Map<string, { count: number; expiresAt: number }>()

  async increment(key: string, ttlMs: number): Promise<number> {
    const now = Date.now()
    if (this.counts.size >= MAX_KEYS) {
      for (const [k, v] of this.counts) if (v.expiresAt <= now) this.counts.delete(k)
      // Still full: drop the oldest so memory stays bounded.
      if (this.counts.size >= MAX_KEYS) this.counts.delete(this.counts.keys().next().value!)
    }
    const current = this.counts.get(key)
    const count = current && current.expiresAt > now ? current.count + 1 : 1
    this.counts.set(key, { count, expiresAt: count === 1 ? now + ttlMs : current!.expiresAt })
    return count
  }
}

export class UpstashStore implements RateLimitStore {
  private url: string
  private token: string

  constructor(url: string, token: string) {
    this.url = url
    this.token = token
  }

  async increment(key: string, ttlMs: number): Promise<number> {
    const res = await fetch(`${this.url}/pipeline`, {
      method: "POST",
      headers: { authorization: `Bearer ${this.token}` },
      body: JSON.stringify([
        ["INCR", key],
        ["PEXPIRE", key, ttlMs],
      ]),
      signal: AbortSignal.timeout(1000),
    })
    if (!res.ok) throw new Error(`upstash ${res.status}`)
    const [incr] = (await res.json()) as { result: number }[]
    return incr.result
  }
}

const memory = new MemoryStore()

function defaultStore(): RateLimitStore {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env
  return url && token ? new UpstashStore(url, token) : memory
}

/** Returns 0 when the call is allowed, otherwise the seconds to wait. */
export async function retryAfterSeconds(ip: string, store = defaultStore()): Promise<number> {
  const now = Date.now()
  // Hashed so no store ever holds a raw address.
  const who = createHash("sha256").update(ip).digest("hex").slice(0, 32)
  for (const { name, max, windowMs } of RULES) {
    const bucket = Math.floor(now / windowMs)
    const key = `reflect:${name}:${who}:${bucket}`
    // If the shared store is down, fall back to this instance's own counts.
    const count = await store.increment(key, windowMs).catch(() => memory.increment(key, windowMs))
    if (count > max) return Math.ceil(((bucket + 1) * windowMs - now) / 1000)
  }
  return 0
}
