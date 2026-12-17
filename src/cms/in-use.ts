import {
  APIError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
  type Config,
  type PayloadRequest,
  type Where,
} from 'payload'

type Doc = Record<string, unknown> & { id: string }

const MOST_PLACES = 5
const ALL = { limit: 0, pagination: false } as const
const text = (label: unknown, otherwise: string) => (typeof label === 'string' ? label : otherwise)

/**
 * ADR-0024 Q10: where an item is used, such as `['Home page', 'Posts: How to start']`. Looks at what
 * visitors see and, unless `publishedOnly`, at the newest draft. Earlier versions and the bin don't count.
 *
 * IDs are never repeated, so finding one anywhere in an item means it's used there. This covers
 * every kind of field, including the writing box, without a list to keep up to date.
 */
export const whereUsed = async (req: PayloadRequest, collection: string, id: string, publishedOnly = false) => {
  const { config, db } = req.payload
  const uses = (doc: unknown) => JSON.stringify(doc ?? null).includes(`"${id}"`)
  // REQ-084 (Q42): with `publishedOnly`, something never published doesn't count.
  const counts = (doc: unknown) => !publishedOnly || (doc as { _status?: string } | null)?._status !== 'draft'
  const places: string[] = []

  for (const { slug, label, versions } of config.globals) {
    const newest = versions?.drafts
      ? (await db.findGlobalVersions({ global: slug, limit: 1, pagination: false, sort: '-updatedAt', req })).docs
      : []
    const saved = await db.findGlobal({ slug, req })
    if ((counts(saved) && uses(saved)) || (!publishedOnly && uses(newest))) places.push(text(label, slug))
  }

  for (const { admin, auth, labels, slug, trash, versions } of config.collections) {
    if (auth || slug === 'action-log' || slug === 'import-records' || slug.startsWith('payload-')) continue
    const where: Where = trash ? { deletedAt: { exists: false } } : {}
    const saved = (await db.find<Doc>({ collection: slug, where, ...ALL, req })).docs
    const drafts = versions?.drafts && !publishedOnly
      ? (await db.queryDrafts<Doc>({ collection: slug, ...ALL, req })).docs
      : []
    const newest = new Map(drafts.map((doc) => [String(doc.id), doc]))
    for (const doc of saved) {
      const draft = newest.get(String(doc.id))
      const isItself = slug === collection && String(doc.id) === id
      if (isItself || !((counts(doc) && uses(doc)) || uses(draft))) continue
      const title = (draft ?? doc)[admin.useAsTitle ?? 'id'] ?? doc.id
      places.push(`${text(labels.plural, slug)}: ${title}`)
    }
  }
  return places
}

const refuseIfUsed = async (req: PayloadRequest, collection: string, id: string, publishedOnly = false) => {
  const places = await whereUsed(req, collection, id, publishedOnly)
  if (!places.length) return
  const more = places.length - MOST_PLACES
  const list = places.slice(0, MOST_PLACES).join(', ') + (more > 0 ? ` and ${more} more` : '')
  throw new APIError(`This is still used in: ${list}. Remove it there first.`, 409, null, true)
}

const beforeBin: CollectionBeforeChangeHook = async ({ collection, data, operation, originalDoc, req }) => {
  if (operation === 'update' && data.deletedAt && !originalDoc.deletedAt) {
    await refuseIfUsed(req, collection.slug, String(originalDoc.id))
  }
  return data
}

/**
 * ADR-0025 R9: a service that a published page uses stays on the website. REQ-084 (Q47): so does a post,
 * such as one picked for the home page.
 */
const beforeUnpublish: CollectionBeforeChangeHook = async ({ collection, data, operation, originalDoc, req }) => {
  if (!['services', 'posts'].includes(collection.slug) || operation !== 'update' || req.context.savesDraft) return data
  const after = { ...originalDoc, ...data }
  if (after._status !== 'draft' || after.deletedAt) return data
  const where = { id: { equals: originalDoc.id } }
  const saved = await req.payload.db.findOne<Doc>({ collection: collection.slug, where, req })
  if (saved?._status === 'published') await refuseIfUsed(req, collection.slug, String(originalDoc.id), true)
  return data
}

const beforeDelete: CollectionBeforeDeleteHook = ({ collection, id, req }) =>
  refuseIfUsed(req, collection.slug, String(id))

const protect = (collection: CollectionConfig): CollectionConfig =>
  collection.auth
    ? collection
    : {
        ...collection,
        hooks: {
          ...collection.hooks,
          beforeChange: [...(collection.hooks?.beforeChange ?? []), beforeBin, beforeUnpublish],
          beforeDelete: [...(collection.hooks?.beforeDelete ?? []), beforeDelete],
        },
      }

/** Stops anything that's still used somewhere from being binned or deleted. */
export const withInUseCheck = (config: Config): Config => ({
  ...config,
  collections: config.collections?.map(protect),
})
