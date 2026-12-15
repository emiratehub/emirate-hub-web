import { revalidateTag } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Config, GlobalAfterChangeHook, PayloadRequest } from 'payload'

/** ADR-0026 W1: everything the website shows is cached under this one tag. */
export const CONTENT_TAG = 'content'

/** Lists the website never shows. Saving them leaves the website's copy alone. */
const NOT_ON_WEBSITE = new Set(['users', 'action-logs', 'import-records', 'lead-statuses'])

/** REQ-010: clears the website's copy, so the next visit shows what was just saved. */
const clear = (req: PayloadRequest) => {
  if (req.context.savesDraft) return
  try {
    revalidateTag(CONTENT_TAG, { expire: 0 })
  } catch {
    // Outside the website (a script or a test) there is no website copy to clear.
  }
}

const afterChange: CollectionAfterChangeHook & GlobalAfterChangeHook = ({ doc, req }) => {
  clear(req)
  return doc
}
const afterDelete: CollectionAfterDeleteHook = ({ doc, req }) => {
  clear(req)
  return doc
}

/** Adds the refresh to every list and page the website shows. */
export const withRefresh = (config: Config): Config => ({
  ...config,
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
})
