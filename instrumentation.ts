import type { Instrumentation } from 'next'

/** Next runs `register` once when the server starts (node_modules/next/dist/docs/app/guides/instrumentation.md). */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NEXT_PHASE === 'phase-production-build') return
  const [{ default: config }, { getPayload }, { startServer }, { copyDirFrom, hasCopy }, { saveCopy }] = await Promise.all([
    import('@payload-config'),
    import('payload'),
    import('./src/server-start'),
    import('./src/web/copy'),
    import('./src/cms/refresh'),
  ])
  // Not awaited: a database that is down must not stop the website starting (it shows the saved copy).
  void startServer({
    env: process.env,
    startPayload: () => getPayload({ config, cron: true }),
    hasCopy: () => hasCopy(),
    writeCopy: (payload) => saveCopy(payload, copyDirFrom()),
    log: console,
  })
}

/** REQ-063 (#223): each server error counts towards the health check's limit (src/web/health.ts). */
export const onRequestError: Instrumentation.onRequestError = async () => {
  const { recordServerError } = await import('./src/web/health')
  recordServerError()
}
