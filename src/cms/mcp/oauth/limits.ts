import type { PayloadRequest } from 'payload'

import { logLine } from '../log'

// ADR-0031 P22: limits and housekeeping for the sign-in. One Node process serves the site (pm2), so an in-memory
// window is enough. nginx limits the same addresses before they get here.
const hits = new Map<string, number[]>()

/**
 * The visitor's address. nginx adds it as the last entry of X-Forwarded-For (`$proxy_add_x_forwarded_for`), so
 * entries before it may be made up by the visitor and are ignored.
 */
export const clientAddress = (req: Pick<PayloadRequest, 'headers'>) =>
  req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'local'

/** True while the caller has made fewer than `max` requests in this bucket in the last `windowMs`. */
export const underLimit = (req: PayloadRequest, bucket: string, max: number, windowMs: number) =>
  underKeyLimit(`${bucket}:${clientAddress(req)}`, max, windowMs)

/** The same window, for any key (a person, say). */
export const underKeyLimit = (key: string, max: number, windowMs: number) => {
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= max) {
    hits.set(key, recent)
    return false
  }
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 10_000) for (const [k, v] of hits) if (!v.some((t) => now - t < 60 * 60 * 1000)) hits.delete(k)
  return true
}

export const MAX_CLIENTS = 1000
const DAY = 24 * 60 * 60 * 1000
let lastSweep = 0

/** Deletes used-up codes, dead connections and unused registrations. At most every 10 minutes. */
export const sweep = async (req: PayloadRequest) => {
  const now = Date.now()
  if (now - lastSweep < 10 * 60 * 1000) return
  lastSweep = now
  const iso = (ms: number) => new Date(ms).toISOString()
  const opts = { overrideAccess: true, req } as const
  try {
    await req.payload.delete({ collection: 'oauth-codes', where: { expiresAt: { less_than: iso(now) } }, ...opts })
    await req.payload.delete({
      collection: 'oauth-tokens',
      where: {
        or: [
          { refreshExpiresAt: { less_than: iso(now - 7 * DAY) } },
          { and: [{ revoked: { equals: true } }, { updatedAt: { less_than: iso(now - 30 * DAY) } }] },
        ],
      },
      ...opts,
    })
    // A registration that never got a token within a day, or a client unused for 60 days.
    await req.payload.delete({
      collection: 'oauth-clients',
      where: {
        or: [
          { and: [{ lastUsedAt: { exists: false } }, { createdAt: { less_than: iso(now - DAY) } }] },
          { lastUsedAt: { less_than: iso(now - 60 * DAY) } },
        ],
      },
      ...opts,
    })
  } catch (error) {
    req.payload.logger.warn(logLine('sweep failed', { error: String(error) }))
  }
}

/** For tests only. */
export const resetLimits = () => {
  hits.clear()
  lastSweep = 0
}
