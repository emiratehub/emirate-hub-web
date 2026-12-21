/**
 * REQ-063 (#223, ADR-0030 P11): what `/api/health` reports, for the deploy's health check and the uptime alert.
 * Only these fields, never error text, hostnames or settings.
 */

/** More server errors than this in 15 minutes makes the site unhealthy. */
export const ERROR_LIMIT = 20
const WINDOW_MS = 15 * 60_000

/** Kept on globalThis, because the error hook and the health route can load this file separately. */
const times: number[] = ((globalThis as { [key: symbol]: number[] | undefined })[Symbol.for('emirate-hub.server-errors')] ??= [])

export const recordServerError = (at = Date.now()) => {
  times.push(at)
  // Only the last window matters, so the list never grows past it.
  const cutoff = at - WINDOW_MS
  while (times.length && times[0] < cutoff) times.shift()
}
export const errorsSince = (ms: number, now = Date.now()) => times.filter((t) => t > now - ms && t <= now).length
export const forgetErrors = () => void times.splice(0)

export type PictureState = 'up' | 'down' | 'disk'
export type Health = {
  status: 200 | 503
  body: { ok: boolean; database: 'up' | 'down'; pictures: PictureState; copyAgeMinutes: number | null; errors15m: number; version: string }
}
type Deps = {
  pingDb: () => Promise<boolean>
  pictures: () => Promise<PictureState>
  copyAgeMinutes: () => Promise<number | null>
  errors15m: () => number
  version: string
}

const within = <T>(work: Promise<T>, ms: number, fallback: T) =>
  Promise.race([work.catch(() => fallback), new Promise<T>((done) => setTimeout(() => done(fallback), ms))])

export const healthOf = async (deps: Deps, { timeoutMs = 3000 } = {}): Promise<Health> => {
  const [db, pictures, copyAgeMinutes] = await Promise.all([
    within(deps.pingDb(), timeoutMs, false),
    within(deps.pictures(), timeoutMs, 'down' as PictureState),
    within(deps.copyAgeMinutes(), timeoutMs, null),
  ])
  const errors15m = deps.errors15m()
  const ok = db && pictures !== 'down' && errors15m <= ERROR_LIMIT
  return {
    status: ok ? 200 : 503,
    body: { ok, database: db ? 'up' : 'down', pictures, copyAgeMinutes, errors15m, version: deps.version },
  }
}
