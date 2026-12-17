import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionConfig, CollectionSlug } from 'payload'

import { addMoveRedirect } from './collections/Redirects'

/**
 * REQ-080 (ADR-0029 Q32): publishing a service or post under a new web name adds a redirect from the
 * address visitors knew. A renamed draft adds nothing until it is published. Publishing also removes any
 * redirect from the item's own address (Q54).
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
    // ADR-0029 Q54: a published item's own address shows the item, not an old redirect.
    if (doc._status === 'published' && doc.webName && !req.context.savesDraft) {
      const own = { collection: 'redirects' as const, where: { from: { equals: `${base}/${doc.webName}` } }, overrideAccess: true, req }
      if ((await req.payload.count(own)).totalDocs > 0) await req.payload.delete({ ...own, depth: 0 })
    }
    return doc
  }
  const { hooks = {} } = collection
  return {
    ...collection,
    hooks: { ...hooks, beforeChange: [...(hooks.beforeChange ?? []), before], afterChange: [...(hooks.afterChange ?? []), after] },
  }
}
