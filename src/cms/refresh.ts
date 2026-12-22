import { revalidatePath, revalidateTag } from 'next/cache'
import { after } from 'next/server'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Config, GlobalAfterChangeHook, Payload, PayloadRequest } from 'payload'

import { clearCopyFailed, markCopyFailed, writeCopy } from '../web/copy'

/** ADR-0026 W1: everything the website shows is cached under this one tag. */
export const CONTENT_TAG = 'content'

/**
 * REQ-010: clears everything the website keeps. The tag clears what was read from Payload. #249: a release
 * builds some pages (Home, About, Services, Blog) from the saved copy, which carries no tag, so the whole
 * layout is cleared too, or those pages would keep their build-time content until the next release.
 */
export const clearWebsiteCache = () => {
  revalidateTag(CONTENT_TAG, { expire: 0 })
  revalidatePath('/', 'layout')
}

/** Lists the website never shows. Saving them leaves the website's copy alone. */
const NOT_ON_WEBSITE = new Set(['users', 'action-log', 'import-records', 'lead-statuses'])

/** REQ-010: clears the website's copy, so the next visit shows what was just saved. */
const clear = (req: PayloadRequest) => {
  if (req.context.savesDraft) return
  try {
    clearWebsiteCache()
  } catch {
    // Outside the website (a script or a test) there is no website copy to clear.
  }
}

/** Where the refresh writes the saved copy, and the website to tell. */
export type RefreshTo = { copyDir: string; siteUrl: string }

/** Lets several changes in a row (an import, say) share one refresh. */
const SETTLE_MS = 300

let queue: Promise<void> = Promise.resolve()
let timer: ReturnType<typeof setTimeout> | undefined
let settled: Promise<void> = Promise.resolve()
let markSettled = () => {}

/** REQ-068, P4: asks the website to clear its cache, for changes made outside it. Needs `REFRESH_SECRET`. */
const tellWebsite = async (payload: Payload, siteUrl: string) => {
  const secret = process.env.REFRESH_SECRET
  if (!secret) {
    payload.logger.warn('The website did not refresh: REFRESH_SECRET is not set, so it keeps its old pages until the next publish in the admin.')
    return
  }
  try {
    const res = await fetch(`${siteUrl}/site-refresh`, { method: 'POST', headers: { 'x-refresh-secret': secret } })
    if (!res.ok) payload.logger.warn(`The website did not refresh: it answered ${res.status}.`)
  } catch {
    payload.logger.warn('The website did not refresh: it could not be reached.')
  }
}

/**
 * REQ-068: writes the saved copy. #157: a failure is marked, so the proxy stops trusting the copy's lists, and
 * logged loudly. Returns whether it was written.
 */
export const saveCopy = async (payload: Payload, dir: string) => {
  try {
    await writeCopy(payload, dir)
    await clearCopyFailed(dir)
    return true
  } catch (error) {
    await markCopyFailed(dir)
    payload.logger.error({
      err: error,
      msg: 'THE SAVED COPY WAS NOT WRITTEN. Visitors see the last good copy if Payload is down, and new pictures may not show. Check the disk, then publish again.',
    })
    return false
  }
}

/** Writes the copy, then clears the website's cache: inside the website directly, otherwise by asking it. */
const refresh = (payload: Payload, to: RefreshTo, inside: boolean) => {
  queue = queue.then(async () => {
    await saveCopy(payload, to.copyDir)
    if (!inside) return tellWebsite(payload, to.siteUrl)
    try {
      clearWebsiteCache()
    } catch {
      await tellWebsite(payload, to.siteUrl)
    }
  })
  return queue
}

/**
 * Payload runs these hooks before the save is final. Inside the website, `after` waits for the response,
 * which comes once the save is final. Outside it (a script, the scheduler or a test), a short wait does.
 */
const refreshOnceFinal = (req: PayloadRequest, to: RefreshTo) => {
  if (req.context.savesDraft) return
  try {
    after(() => refresh(req.payload, to, true))
    return
  } catch {
    // Not inside a website request.
  }
  if (!timer) settled = new Promise((resolve) => (markSettled = resolve))
  clearTimeout(timer)
  timer = setTimeout(() => {
    timer = undefined
    void refresh(req.payload, to, false).finally(markSettled)
  }, SETTLE_MS)
}

/** Resolves once every refresh asked for so far has finished. For scripts and tests. */
export const refreshed = async () => {
  await settled
  await queue
}

/** P4: refreshes now, for changes made outside the website once they are final (the import, the scheduler). */
export const refreshAll = async (payload: Payload) => {
  const to = payload.config.custom?.refreshTo as RefreshTo | undefined
  if (!to) return
  // A refresh still waiting would only repeat this one.
  if (timer) {
    clearTimeout(timer)
    timer = undefined
    markSettled()
  }
  await refresh(payload, to, false)
}

/** Adds the refresh to every list and page the website shows. */
export const withRefresh =
  (to: RefreshTo) =>
  (config: Config): Config => {
    const afterChange: CollectionAfterChangeHook & GlobalAfterChangeHook = ({ doc, req }) => {
      clear(req)
      refreshOnceFinal(req, to)
      return doc
    }
    const afterDelete: CollectionAfterDeleteHook = ({ doc, req }) => {
      clear(req)
      refreshOnceFinal(req, to)
      return doc
    }
    return {
      ...config,
      custom: { ...config.custom, refreshTo: to },
      collections: config.collections?.map((collection) =>
        NOT_ON_WEBSITE.has(collection.slug)
          ? collection
          : {
              ...collection,
              hooks: {
                ...collection.hooks,
                afterChange: [...(collection.hooks?.afterChange ?? []), afterChange],
                afterDelete: [...(collection.hooks?.afterDelete ?? []), afterDelete],
              },
            },
      ),
      globals: config.globals?.map((global) => ({
        ...global,
        hooks: { ...global.hooks, afterChange: [...(global.hooks?.afterChange ?? []), afterChange] },
      })),
    }
  }
