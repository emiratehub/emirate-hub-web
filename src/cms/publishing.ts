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
import { problemInText } from './text-links'

/** ADR-0024 Q6 */
export const VERSIONS_KEPT = 50

const refuse = (message: string, status: number) => new APIError(message, status, null, true)

type SaveArgs = {
  data?: { _status?: string; deletedAt?: unknown }
  draft?: boolean
  unpublishAllLocales?: boolean
}

/**
 * Payload checks only the boxes in the request when something is unpublished or binned. Refuse
 * requests that use this to publish without the checks.
 */
const beforeSave = (req: PayloadRequest, args: object) => {
  const { data, draft, unpublishAllLocales } = args as SaveArgs
  // Only `beforeOperation` sees these as they were sent. The checks below need them later.
  req.context.savesDraft = draft === true
  req.context.asksToPublish = data?._status === 'published'
  if (unpublishAllLocales && data?._status !== 'draft') {
    throw refuse('Publish or unpublish, not both at once.', 400)
  }
  if (data?.deletedAt && (draft || data._status === 'published')) {
    throw refuse("Something in the bin can't be published or saved as a draft.", 400)
  }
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

/** ADR-0029 Q68: drafts save themselves while someone types, so the preview panel keeps up. */
const AUTOSAVE = { interval: 800, showSaveDraftButton: true }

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
    // REQ-079 (ADR-0029 Q30): publishing and unpublishing can be scheduled.
    versions: { drafts: { schedulePublish: true, autosave: AUTOSAVE }, maxPerDoc: VERSIONS_KEPT },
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
        ({ args, req }) => beforeSave(req, args),
        ...(hooks.beforeOperation ?? []),
      ],
      beforeChange: [
        // Refused before saving, because a bulk change keeps the items that were already saved.
        async ({ data, operation, originalDoc, req }) => {
          const after = { ...originalDoc, ...data }
          const leavesBin = originalDoc?.deletedAt && !after.deletedAt
          // It may no longer pass the checks, which Payload skips here unless it's being published.
          if (leavesBin && !req.context.asksToPublish) return { ...data, _status: 'draft' }
          if (after._status === 'published' && !after.deletedAt) {
            const itself = { relationTo: slug, value: String(originalDoc?.id) }
            const problem = await problemInText(req, after, itself)
            if (problem) throw refuse(problem, 400)
          }
          if (!onlyAdminsUnpublish || operation !== 'update' || req.user?.role !== 'editor') return data
          const where = { id: { equals: originalDoc.id } }
          const findPublic = () =>
            req.payload.db.findOne<{ id: string; _status?: string }>({ collection: slug, where, req })
          if (await takesDown(req, after, findPublic)) {
            throw refuse('Only an admin can take this off the website.', 403)
          }
          return data
        },
        ...(hooks.beforeChange ?? []),
      ],
    },
  }
}

/** REQ-009 (#62): visitors get only the switch of a section that is off, not the text it keeps. Staff see everything. */
const hideSwitchedOff = (doc: Record<string, unknown>, req: PayloadRequest) => {
  if (isStaff({ req } as never)) return doc
  const isOff = (value: unknown) => typeof value === 'object' && value !== null && (value as { shown?: unknown }).shown === false
  return Object.fromEntries(Object.entries(doc).map(([name, value]) => [name, isOff(value) ? { shown: false } : value]))
}

/** Drafts and earlier versions for a website page. Once published, it can't be unpublished. */
export const pageWithDrafts = (global: GlobalConfig): GlobalConfig => {
  const { hooks = {} } = global
  const slug = global.slug as GlobalSlug
  return {
    ...global,
    // REQ-079 (ADR-0029 Q30): publishing can be scheduled. Unpublishing stays refused, as by hand.
    versions: { drafts: { schedulePublish: true, autosave: AUTOSAVE }, max: VERSIONS_KEPT },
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
      afterRead: [...(hooks.afterRead ?? []), ({ doc, req }) => hideSwitchedOff(doc, req)],
      beforeOperation: [
        ({ args, req }) => beforeSave(req, args),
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
