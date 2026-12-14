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
  type Field,
  type GlobalAfterChangeHook,
  type GlobalBeforeChangeHook,
  type GlobalConfig,
  LockedAuth,
  type PayloadRequest,
  type SanitizedCollectionConfig,
  type SanitizedGlobalConfig,
} from 'payload'

import { actionLog } from '../collections/ActionLog'
import { type Action, record, recordFailedSignIn } from './record'

type Doc = Record<string, unknown>

/** Recorded as their own action, or of no interest to a reader. */
const NOT_LISTED = new Set([
  ...['id', 'createdAt', 'updatedAt', 'deletedAt', '_status', 'password'],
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

/** A linked item may arrive whole or as its ID. Both count as the same value. */
const comparable = (value: unknown) =>
  JSON.stringify(value ?? null, (_, v) => (v?.id && v.createdAt ? v.id : v))

const changedFields = (
  { flattenedFields }: Pick<SanitizedCollectionConfig | SanitizedGlobalConfig, 'flattenedFields'>,
  before: Doc,
  after: Doc,
) =>
  Object.keys(after)
    .filter((name) => !NOT_LISTED.has(name) && comparable(before[name]) !== comparable(after[name]))
    .map((name) => {
      const field = flattenedFields.find((f) => 'name' in f && f.name === name) as Field | undefined
      return field && 'label' in field && typeof field.label === 'string' ? field.label : name
    })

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
  notes(req).set(`${collection.slug}:${id}`, {
    item: itemOf(collection, after),
    fields: changedFields(collection, newRole ? { ...originalDoc, role: after.role } : originalDoc, after),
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

  const { item, fields, moved, newPassword, newRole, savesAs, wasPublic } = noted
  const save = (action: Action, changed?: string[]) =>
    record(req, { action, area, ...item, fields: changed })

  if (moved) {
    await save(moved)
  } else if (collection.versions?.drafts) {
    if (nowPublic && savesAs === 'published') await save('published', fields)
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
  if (doc) await record(req, { action: 'deleted', area: areaOf(collection), ...itemOf(collection, doc) })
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
  return data
}

const recordGlobalChange: GlobalAfterChangeHook = async ({ doc, global, req }) => {
  const fields = req.context.actionLogGlobalFields as string[]
  await record(req, { action: 'changed', area: labelOf(global), fields })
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
