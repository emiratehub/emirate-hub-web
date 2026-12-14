import {
  APIError,
  type CollectionConfig,
  type CollectionSlug,
  type Endpoint,
  type GlobalConfig,
  type GlobalSlug,
  type PayloadRequest,
} from 'payload'

import { isStaff } from './access'

/** ADR-0024 Q6 */
export const VERSIONS_KEPT = 50

const refuse = (message: string, status: number) => new APIError(message, status, null, true)

/** Payload tells only `beforeOperation` whether this save is a draft. `staysPublic` needs it later. */
const noteDraft = (req: PayloadRequest, args: object) => {
  req.context.savesDraft = 'draft' in args && args.draft === true
}

/** Whether this save takes something off the website that visitors can see now. */
const takesDown = async (
  req: PayloadRequest,
  after: { _status?: string },
  findPublic: () => Promise<{ _status?: string } | null>,
) => {
  if (req.context.savesDraft || after._status === 'published') return false
  return (await findPublic())?._status === 'published'
}

/**
 * ADR-0024 Q5: an earlier version comes back as a draft. Payload's own "restore as draft" replaces
 * what visitors see on a settings page and skips the checks, so this saves it as a normal draft.
 */
const restoreAsDraft = (
  findVersion: (req: PayloadRequest, id: string) => Promise<{ parent?: unknown; version: object }>,
  saveDraft: (req: PayloadRequest, data: Record<string, unknown>, parent: unknown) => Promise<object>,
): Endpoint => ({
  path: '/versions/:id',
  method: 'post',
  handler: async (req) => {
    const { parent, version } = await findVersion(req, String(req.routeParams?.id))
    const data: Record<string, unknown> = { ...version, _status: 'draft' }
    for (const name of ['id', 'createdAt', 'updatedAt', 'deletedAt', 'globalType']) delete data[name]
    // Not Payload's own `isRestoringVersion`, which stops locked fields from keeping their value.
    req.context.restoresVersion = true
    const doc = await saveDraft(req, data, parent)
    return Response.json({ ...doc, message: 'Restored as a draft. Check it, then publish it.' })
  },
})

/** Drafts, earlier versions and a bin for a list. */
export const withDrafts = (
  collection: CollectionConfig,
  { onlyAdminsUnpublish = false }: { onlyAdminsUnpublish?: boolean } = {},
): CollectionConfig => {
  const { hooks = {} } = collection
  const slug = collection.slug as CollectionSlug
  return {
    ...collection,
    trash: true,
    versions: { drafts: true, maxPerDoc: VERSIONS_KEPT },
    access: { readVersions: isStaff, ...collection.access },
    endpoints: [
      restoreAsDraft(
        (req, id) =>
          req.payload.findVersionByID({ collection: slug, id, depth: 0, overrideAccess: false, req }),
        (req, data, parent) =>
          req.payload.update({
            collection: slug,
            id: String(parent),
            data,
            draft: true,
            overrideAccess: false,
            req,
          }),
      ),
      ...(collection.endpoints || []),
    ],
    hooks: {
      ...hooks,
      beforeOperation: [
        ({ args, req }) => noteDraft(req, args),
        ...(hooks.beforeOperation ?? []),
      ],
      beforeChange: [
        // Refused before saving, because a bulk change keeps the items that were already saved.
        async ({ data, operation, originalDoc, req }) => {
          if (!onlyAdminsUnpublish || operation !== 'update' || req.user?.role !== 'editor') return data
          const where = { id: { equals: originalDoc.id } }
          const findPublic = () =>
            req.payload.db.findOne<{ id: string; _status?: string }>({ collection: slug, where, req })
          if (await takesDown(req, { ...originalDoc, ...data }, findPublic)) {
            throw refuse('Only an admin can take this off the website.', 403)
          }
          return data
        },
        ...(hooks.beforeChange ?? []),
      ],
    },
  }
}

/** Drafts and earlier versions for a website page. Once published, it can't be unpublished. */
export const pageWithDrafts = (global: GlobalConfig): GlobalConfig => {
  const { hooks = {} } = global
  const slug = global.slug as GlobalSlug
  return {
    ...global,
    versions: { drafts: true, max: VERSIONS_KEPT },
    access: { readVersions: isStaff, ...global.access },
    endpoints: [
      restoreAsDraft(
        (req, id) => req.payload.findGlobalVersionByID({ slug, id, depth: 0, overrideAccess: false, req }),
        (req, data) => req.payload.updateGlobal({ slug, data: data as never, draft: true, overrideAccess: false, req }),
      ),
      ...(global.endpoints || []),
    ],
    hooks: {
      ...hooks,
      beforeOperation: [
        ({ args, req }) => noteDraft(req, args),
        ...(hooks.beforeOperation ?? []),
      ],
      beforeChange: [
        async ({ data, originalDoc, req }) => {
          const findPublic = () => req.payload.db.findGlobal<{ _status?: string }>({ slug, req })
          if (await takesDown(req, { ...originalDoc, ...data }, findPublic)) {
            throw refuse("This page can't be unpublished. Switch its sections off instead.", 400)
          }
          return data
        },
        ...(hooks.beforeChange ?? []),
      ],
    },
  }
}
