import {
  APIError,
  AuthenticationError,
  type CollectionAfterChangeHook,
  type CollectionAfterErrorHook,
  type CollectionAfterLoginHook,
  type CollectionAfterLogoutHook,
  type CollectionAfterOperationHook,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionBeforeOperationHook,
  type CollectionConfig,
  type Config,
  type GlobalAfterChangeHook,
  type GlobalBeforeChangeHook,
  type GlobalConfig,
  LockedAuth,
  type PayloadRequest,
  type SanitizedCollectionConfig,
  type SanitizedGlobalConfig,
} from 'payload'

import { actionLog } from '../collections/ActionLog'
import { type Action, type Entry, personFor, record, recordFailedSignIn } from './record'

type Doc = Record<string, unknown>

/** Recorded as their own action, or of no interest to a reader. */
const NOT_LISTED = new Set([
  ...['id', 'updatedAt', 'deletedAt', '_status', 'password', 'url', 'thumbnailURL'],
  ...['sessions', 'loginAttempts', 'lockUntil', 'collection', '_strategy', 'globalType'],
  ...['resetPasswordToken', 'resetPasswordExpiration', 'resetPasswordRequestedAt'],
])

const labelOf = (entity: { label?: unknown; slug: string }) =>
  typeof entity.label === 'string' ? entity.label : entity.slug

const areaOf = (collection: SanitizedCollectionConfig) =>
  labelOf({ label: collection.labels.plural, slug: collection.slug })

const itemOf = (collection: SanitizedCollectionConfig, item: object) => {
  const doc = item as Doc
  return { item: String(doc[collection.admin.useAsTitle ?? 'id'] ?? doc.id), itemId: String(doc.id) }
}

/**
 * A linked item may arrive whole or as its ID. Both count as the same value. A section's boxes are put in a
 * fixed order, because the admin sends them in another order than the saved copy (#184).
 */
const comparable = (value: unknown) =>
  JSON.stringify(value ?? null, (_, v) => {
    if (v?.id && v.createdAt) return v.id
    if (v && typeof v === 'object' && !Array.isArray(v)) return Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
    return v
  })

/** Payload adds each size's address when it reads an image, so it isn't a change. */
const withoutAddresses = (sizes: unknown) =>
  Object.values((sizes ?? {}) as Record<string, Doc>).map((size) => ({ ...size, url: undefined }))

type Flattened = SanitizedCollectionConfig['flattenedFields'][number]

const changedOnes = (
  { flattenedFields }: Pick<SanitizedCollectionConfig | SanitizedGlobalConfig, 'flattenedFields'>,
  before: Doc,
  after: Doc,
) =>
  // Only real fields, so nobody can write their own text into the log by inventing one.
  flattenedFields
    .filter(({ name }) => name in after && !NOT_LISTED.has(name))
    .filter(({ name }) => comparable(before[name]) !== comparable(after[name]))

const changedFields = (...args: Parameters<typeof changedOnes>) => changedOnes(...args).map((field) => fieldLabel(field))

/** #176 (ADR-0029 Q66): boxes whose values are short enough to keep. Secrets and hidden boxes never are. */
const KEPT_TYPES = new Set(['text', 'textarea', 'email', 'select', 'radio', 'number', 'checkbox', 'date', 'relationship', 'upload'])
const SECRET = new Set(['password', 'hash', 'salt', 'apiKey', 'apiKeyIndex', 'enableAPIKey'])
const keepsValue = (field: Flattened) =>
  KEPT_TYPES.has(field.type) && !SECRET.has(field.name) && !(field.admin as { hidden?: boolean } | undefined)?.hidden

const MOST = 300
const textOf = (value: unknown): string | undefined => {
  if (value === null || value === undefined || value === '') return undefined
  if (Array.isArray(value)) return value.map(textOf).filter(Boolean).join(', ') || undefined
  if (typeof value === 'object') return textOf((value as Doc).id) ?? JSON.stringify(value)
  const text = String(value)
  return text.length > MOST ? `${text.slice(0, MOST)}…` : text
}

/** Old and new values, kept only for lists with no Versions, which have nowhere else to keep them. */
const valuesOf = (collection: SanitizedCollectionConfig, fields: Flattened[], before: Doc, after?: Doc) =>
  collection.versions
    ? []
    : fields.filter(keepsValue).map((field) => ({
        field: fieldLabel(field),
        before: textOf(before[field.name]),
        ...(after && { after: textOf(after[field.name]) }),
      }))

/** A field's label. A section's own label sits in `custom.label`, since its collapsible shows it (#172). */
const fieldLabel = (field: { name: string; label?: unknown; custom?: Record<string, unknown> }) => {
  if ('label' in field && typeof field.label === 'string') return field.label
  return typeof field.custom?.label === 'string' ? field.custom.label : field.name
}

/** The admin saves drafts by itself while someone types (ADR-0029 Q68). */
const isAutosave = ({ query }: PayloadRequest) => query?.autosave === 'true' || query?.autosave === true

const SITTING_MS = 30 * 60 * 1000

/**
 * #182 (Q68): an automatic save joins the same person's "draft saved" entry for the item, if that is still
 * the item's latest entry and is under 30 minutes old, so typing makes one entry, not one per pause.
 * Returns whether it joined one.
 */
const joinedAutosave = async (req: PayloadRequest, entry: Entry) => {
  if (!isAutosave(req) || entry.action !== 'draft saved') return false
  const sameItem = entry.itemId ? { itemId: { equals: entry.itemId } } : { itemId: { exists: false } }
  const { docs } = await req.payload.db.find<{ id: string; action: string; person: string; fields?: string[]; createdAt: string }>({
    collection: 'action-log',
    where: { and: [{ area: { equals: entry.area } }, sameItem] },
    sort: '-createdAt',
    limit: 1,
    pagination: false,
    req,
  })
  const last = docs[0]
  if (!last || last.action !== 'draft saved' || last.person !== personFor(req)) return false
  if (Date.now() - new Date(last.createdAt).getTime() > SITTING_MS) return false
  const fields = [...new Set([...(last.fields ?? []), ...(entry.fields ?? [])])]
  await req.payload.db.updateOne({ collection: 'action-log', id: last.id, data: { fields }, req })
  return true
}

/** Saves the entry, or adds it to the entry this automatic save belongs with. */
const recordOrJoin = async (req: PayloadRequest, entry: Entry) => {
  if (!(await joinedAutosave(req, entry))) await record(req, entry)
}

/** Set by Payload, or by our own endpoint in `publishing.ts`. */
const restoresVersion = ({ context }: PayloadRequest) =>
  Boolean(context.restoresVersion || context.isRestoringVersion)

/** What visitors see now, which can differ from the newest draft. */
const isPublic = async (req: PayloadRequest, collection: SanitizedCollectionConfig, id: string) => {
  if (!collection.versions?.drafts) return false
  const row = await req.payload.db.findOne<{ id: string; _status?: string }>({
    collection: collection.slug,
    where: { id: { equals: id } },
    req,
  })
  return row?._status === 'published'
}

/**
 * What a change will do, noted just before it is saved. `recordChange` can't work this out later:
 * the item it gets may be incomplete, because a request can ask for only part of the answer.
 */
type Noted = {
  item: { item: string; itemId: string }
  fields: string[]
  wasPublic: boolean
  savesAs?: unknown
  moved?: 'binned' | 'restored'
  newPassword: boolean
  newRole: boolean
  values: { field: string; before?: string; after?: string }[]
}
/** One request can change many items, so each has its own note. */
const notes = (req: PayloadRequest) =>
  (req.context.actionLogNotes ??= new Map()) as Map<string, Noted>

const noteBeforeChange: CollectionBeforeChangeHook = async (args) => {
  const { collection, data, operation, originalDoc, req } = args
  if (operation !== 'update') return data
  const { id } = originalDoc
  const after = { ...originalDoc, ...data, id }
  const moved = Boolean(after.deletedAt) !== Boolean(originalDoc.deletedAt)
  const newRole = Boolean(collection.auth) && after.role !== originalDoc.role
  const before = { ...originalDoc }
  if (newRole) before.role = after.role // Recorded as its own action.
  if (collection.upload) {
    before.sizes = withoutAddresses(before.sizes)
    after.sizes = withoutAddresses(after.sizes)
  }
  const newPicture = collection.upload && req.file ? ['Picture'] : []
  const changed = changedOnes(collection, before, after)
  notes(req).set(`${collection.slug}:${id}`, {
    item: itemOf(collection, after),
    fields: [...newPicture, ...changed.map((field) => fieldLabel(field))],
    values: valuesOf(collection, changed, before, after),
    wasPublic: await isPublic(req, collection, id),
    savesAs: after._status,
    moved: moved ? (after.deletedAt ? 'binned' : 'restored') : undefined,
    newPassword: Boolean(collection.auth && data.password),
    newRole,
  })
  return data
}

const recordChange: CollectionAfterChangeHook = async ({ collection, data, doc, operation, req }) => {
  const area = areaOf(collection)
  const nowPublic = await isPublic(req, collection, doc.id)
  const noted = notes(req).get(`${collection.slug}:${doc.id}`)

  if (operation === 'create' || !noted) {
    const item = itemOf(collection, { ...data, id: doc.id })
    await record(req, { action: operation === 'create' ? 'created' : 'changed', area, ...item })
    if (nowPublic && operation === 'create') await record(req, { action: 'published', area, ...item })
    return doc
  }

  const { item, fields, moved, newPassword, newRole, savesAs, values, wasPublic } = noted
  const save = (action: Action, changed?: string[]) =>
    recordOrJoin(req, { action, area, ...item, fields: changed, ...(action === 'changed' && values.length > 0 && { values }) })

  if (restoresVersion(req)) {
    await save('version restored', fields)
    return doc
  }
  if (moved) await save(moved)
  if (collection.versions?.drafts) {
    const published = nowPublic && savesAs === 'published'
    if (moved && !(moved === 'restored' && published)) {
      if (fields.length) await save('changed', fields)
      return doc
    }
    if (published) await save('published', fields)
    else if (wasPublic && !nowPublic) await save('unpublished', fields)
    else await save('draft saved', fields)
  } else {
    if (newPassword) await save('password changed')
    if (newRole) await save('role changed')
    if (fields.length) await save('changed', fields)
  }
  return doc
}

/** Runs before the item goes, so a log problem also stops an image's files from being deleted. */
const recordDelete: CollectionBeforeDeleteHook = async ({ collection, id, req }) => {
  const doc = await req.payload.db.findOne<Doc & { id: string }>({
    collection: collection.slug,
    where: { id: { equals: id } },
    req,
  })
  if (!doc) return
  // #176: with no Versions, what the item was is kept in the entry, so a deleted redirect can be put back.
  const values = valuesOf(collection, collection.flattenedFields, doc).filter((value) => value.before !== undefined)
  await record(req, { action: 'deleted', area: areaOf(collection), ...itemOf(collection, doc), ...(values.length > 0 && { values }) })
}

/**
 * When many items change at once, Payload saves the ones that worked even if others failed.
 * This is its last step before saving, so stop here if any entry is missing.
 */
const undoIfNotRecorded: CollectionAfterOperationHook = ({ req, result }) => {
  if (req.context.actionLogFailed) throw new APIError('The action log could not be saved.', 500)
  return result
}

const noteBeforeGlobalChange: GlobalBeforeChangeHook = ({ data, global, originalDoc, req }) => {
  req.context.actionLogGlobalFields = changedFields(global, originalDoc ?? {}, data)
  req.context.actionLogGlobalStatus = data._status ?? originalDoc?._status
  return data
}

const recordGlobalChange: GlobalAfterChangeHook = async ({ data, doc, global, previousDoc, req }) => {
  const restored = restoresVersion(req)
  // Payload skips `beforeChange` when it restores a settings page itself.
  const fields =
    (req.context.actionLogGlobalFields as string[] | undefined) ??
    changedFields(global, previousDoc ?? {}, data ?? doc)
  let action: Action = restored ? 'version restored' : 'changed'
  if (!restored && global.versions?.drafts) {
    // Pages can't be unpublished, so a save is either a draft or goes public.
    action = req.context.actionLogGlobalStatus === 'published' ? 'published' : 'draft saved'
  }
  await recordOrJoin(req, { action, area: labelOf(global), fields })
  return doc
}

const noteReset: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation === 'resetPassword') req.context.resettingPassword = true
  return args
}

const recordSignIn: CollectionAfterLoginHook = async ({ collection, req, user }) => {
  const entry = { area: areaOf(collection), ...itemOf(collection, user) }
  if (req.context.resettingPassword) await record(req, { action: 'password changed', ...entry }, user)
  await record(req, { action: 'signed in', ...entry }, user)
}

const recordSignOut: CollectionAfterLogoutHook = async ({ collection, req }) => {
  if (!req.user) return
  await record(req, { action: 'signed out', area: areaOf(collection), ...itemOf(collection, req.user) })
}

const findAccount = async (req: PayloadRequest, collection: SanitizedCollectionConfig, email: unknown) => {
  if (typeof email !== 'string') return null
  return req.payload.db.findOne<Doc & { id: string; name?: string; email?: string; lockUntil?: string }>({
    collection: collection.slug,
    where: { email: { equals: email.trim().toLowerCase() } },
  })
}

const recordUnlock: CollectionAfterOperationHook = async ({ args, collection, operation, req, result }) => {
  if (operation !== 'unlock') return result
  const account = await findAccount(req, collection, (args as { data?: { email?: string } }).data?.email)
  if (account) {
    await record(req, { action: 'unlocked', area: areaOf(collection), ...itemOf(collection, account) })
  }
  return result
}

const recordSignInError: CollectionAfterErrorHook = async ({ collection, error, req }) => {
  if (!(error instanceof AuthenticationError || error instanceof LockedAuth)) return
  // An unknown email is never saved: people sometimes type their password there (ADR-0023 P6).
  const account = await findAccount(req, collection, req.data?.email).catch(() => null)
  const isLocked = Boolean(account?.lockUntil && new Date(account.lockUntil) > new Date())
  const action = isLocked ? 'locked out' : 'sign-in failed'
  await recordFailedSignIn(req.payload, { action, area: areaOf(collection) }, account ?? undefined)
}

const logCollection = (collection: CollectionConfig): CollectionConfig => {
  const { hooks = {} } = collection
  const add = <T>(existing: T[] | undefined, ...ours: T[]) => [...(existing ?? []), ...ours]
  return {
    ...collection,
    hooks: {
      ...hooks,
      beforeChange: add(hooks.beforeChange, noteBeforeChange),
      afterChange: add(hooks.afterChange, recordChange),
      beforeDelete: add(hooks.beforeDelete, recordDelete),
      afterOperation: add(hooks.afterOperation, undoIfNotRecorded),
      ...(collection.auth && {
        beforeOperation: add(hooks.beforeOperation, noteReset),
        afterOperation: add(hooks.afterOperation, undoIfNotRecorded, recordUnlock),
        afterLogin: add(hooks.afterLogin, recordSignIn),
        afterLogout: add(hooks.afterLogout, recordSignOut),
        afterError: add(hooks.afterError, recordSignInError),
      }),
    },
  }
}

const logGlobal = (global: GlobalConfig): GlobalConfig => ({
  ...global,
  hooks: {
    ...global.hooks,
    beforeChange: [...(global.hooks?.beforeChange ?? []), noteBeforeGlobalChange],
    afterChange: [...(global.hooks?.afterChange ?? []), recordGlobalChange],
  },
})

/** REQ-050: adds the action log, and records every collection and settings page in it. */
export const withActionLog = (config: Config): Config => ({
  ...config,
  collections: [...(config.collections ?? []).map(logCollection), actionLog],
  globals: config.globals?.map(logGlobal),
  onInit: async (payload) => {
    await config.onInit?.(payload)
    // MongoDB deletes each entry once its `expiresAt` has passed.
    await payload.db.collections[actionLog.slug].collection.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0 },
    )
  },
})
