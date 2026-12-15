import type { CollectionSlug, GlobalSlug, Payload, TypedUser, Where } from 'payload'

import type { Config } from '../../payload-types'

type Collections = Config['collections']
type Globals = Config['globals']

/** Who is reading. Visitors see only what is published. A signed-in editor previewing sees drafts. */
export type Reader = { draft?: boolean; user?: TypedUser | null }

/** For settings only the website's server may read, such as Search and tracking. */
type ServerRead = { server?: boolean }

const as = ({ draft = false, user = null }: Reader = {}) => ({
  draft,
  user,
  overrideAccess: false,
  depth: 2,
  context: { readsForWebsite: true },
})

/** Everything in a list that this reader may see. */
export const readList = async <S extends CollectionSlug>(
  payload: Payload,
  collection: S,
  { where, sort, ...reader }: Reader & { where?: Where; sort?: string } = {},
): Promise<Collections[S][]> => {
  const { docs } = await payload.find({ collection, where, sort, limit: 0, pagination: false, ...as(reader) })
  return docs as Collections[S][]
}

/** One item by its web name, or null if this reader may not see it. */
export const readOne = async <S extends CollectionSlug>(payload: Payload, collection: S, webName: string, reader?: Reader) =>
  (await readList(payload, collection, { where: { webName: { equals: webName } }, ...reader }))[0] ?? null

/** A page or settings page, or null if it was never published. */
export const readGlobal = async <S extends GlobalSlug>(
  payload: Payload,
  slug: S,
  { server = false, ...reader }: Reader & ServerRead = {},
): Promise<Globals[S] | null> => {
  const doc = (await payload.findGlobal({ slug, ...as(reader), overrideAccess: server })) as Globals[S] & { _status?: string; updatedAt?: string }
  // Payload returns an empty page, not nothing, when the reader may not see it.
  if (!doc || !doc.updatedAt || (!reader.draft && doc._status === 'draft')) return null
  return doc
}
