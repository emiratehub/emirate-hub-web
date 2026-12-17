import type { Payload } from 'payload'

export type StartDeps = {
  env: Record<string, string | undefined>
  /** Starts Payload with its schedule timer. */
  startPayload: () => Promise<Payload>
  hasCopy: () => Promise<boolean>
  writeCopy: (payload: Payload) => Promise<unknown>
  log: { warn: (message: string) => void; error: (message: string) => void }
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

/**
 * #157: what the website server does once, when it starts (from `instrumentation.ts`).
 * - REQ-079 (P3): starts Payload and its once-a-minute schedule timer, so schedules run with no admin visit.
 * - Warns when REFRESH_SECRET is missing: scheduled changes and imports can't then refresh the website.
 * - REQ-068: writes the saved copy when there's none, so pictures and the fallback work from the first visit.
 * Never throws: with the database down, the website still starts and shows the saved copy.
 */
export const startServer = async ({ env, startPayload, hasCopy, writeCopy, log }: StartDeps) => {
  if (!env.REFRESH_SECRET) {
    log.warn(
      'REFRESH_SECRET is not set. Scheduled publishing and imports will change the content, but the website keeps its old pages until someone publishes in the admin. Set REFRESH_SECRET in the server settings.',
    )
  }
  let payload: Payload
  try {
    payload = await startPayload()
  } catch (error) {
    log.error(
      `Payload could not start (${messageOf(error)}), so scheduled publishing waits until the database is back and someone opens the admin, or the server restarts. Visitors get the saved copy.`,
    )
    return
  }
  if (!(await hasCopy())) await writeCopy(payload)
}
