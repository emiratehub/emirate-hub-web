import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionConfig, CollectionSlug } from 'payload'

import { addMoveRedirect } from './collections/Redirects'

/**
 * REQ-080 (ADR-0029 Q32): publishing a service or post under a new web name adds a redirect from the
 * address visitors knew. A renamed draft adds nothing until it is published.
 */
export const withMoveRedirect = (collection: CollectionConfig, base: string): CollectionConfig => {
  const slug = collection.slug as CollectionSlug
  const before: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
    if (operation !== 'update' || data._status !== 'published' || !originalDoc?.id || req.context.savesDraft) return data
    const live = (await req.payload.findByID({ collection: slug, id: originalDoc.id, depth: 0, overrideAccess: true, req, disableErrors: true })) as {
      _status?: string
      webName?: string
    } | null
    if (live?._status === 'published' && live.webName && data.webName && live.webName !== data.webName) {
      req.context[`moved:${originalDoc.id}`] = { from: `${base}/${live.webName}`, to: `${base}/${data.webName}` }
    }
    return data
  }
  const after: CollectionAfterChangeHook = async ({ doc, req }) => {
    const moved = req.context[`moved:${doc.id}`] as { from: string; to: string } | undefined
    if (moved) {
      delete req.context[`moved:${doc.id}`]
      await addMoveRedirect(req, moved.from, moved.to)
    }
    return doc
  }
  const { hooks = {} } = collection
  return {
    ...collection,
    hooks: { ...hooks, beforeChange: [...(hooks.beforeChange ?? []), before], afterChange: [...(hooks.afterChange ?? []), after] },
  }
}
