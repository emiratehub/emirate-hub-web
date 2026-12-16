import type { AfterErrorHook, CollectionBeforeChangeHook, Config, GlobalBeforeChangeHook, PayloadRequest } from 'payload'

/** The database's word for two changes to the same item at the same moment. */
const isWriteConflict = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false
  const e = error as { code?: unknown; codeName?: unknown; message?: unknown; errorLabels?: unknown; cause?: unknown }
  return (
    e.code === 112 ||
    e.codeName === 'WriteConflict' ||
    (Array.isArray(e.errorLabels) && e.errorLabels.includes('TransientTransactionError')) ||
    /write ?conflict|TransientTransactionError/i.test(String(e.message ?? '')) ||
    isWriteConflict(e.cause)
  )
}

/** REQ-050 (#62): whoever loses a same-moment save is told to try again, not "Something went wrong". */
const tryAgain: AfterErrorHook = ({ error }) =>
  isWriteConflict(error)
    ? { status: 409, response: { errors: [{ message: 'Someone else saved this at the same moment. Please try again.' }] } }
    : undefined

const SKIP = new Set(['media', 'action-log', 'import-records'])

/**
 * REQ-050 (#62): a save marks each picture it uses, as part of the same change. Binning a picture
 * changes the picture too, so if both happen at the same moment the database lets only one through,
 * and a published item can never end up with a binned picture.
 */
const markPictures = async (req: PayloadRequest, data: unknown) => {
  const ids = [...new Set(JSON.stringify(data ?? null).match(/"[0-9a-f]{24}"/g) ?? [])].map((id) => id.slice(1, -1))
  if (!ids.length) return
  const { docs } = await req.payload.db.find<{ id: string }>({ collection: 'media', where: { id: { in: ids } }, limit: 0, pagination: false, req })
  if (!docs.length) return
  // `updatedAt: null` keeps the picture's own "updated" time, which the import compares against.
  const where = { id: { in: docs.map(({ id }) => String(id)) } }
  await req.payload.db.updateMany({ collection: 'media', where, data: { usedAt: new Date().toISOString(), updatedAt: null }, req })
}
const onCollection: CollectionBeforeChangeHook = async ({ data, req }) => {
  await markPictures(req, data)
  return data
}
const onGlobal: GlobalBeforeChangeHook = async ({ data, req }) => {
  await markPictures(req, data)
  return data
}

export const withAtOnce = (config: Config): Config => ({
  ...config,
  hooks: { ...config.hooks, afterError: [...(config.hooks?.afterError ?? []), tryAgain] },
  collections: config.collections?.map((collection) =>
    collection.auth || SKIP.has(collection.slug)
      ? collection
      : { ...collection, hooks: { ...collection.hooks, beforeChange: [...(collection.hooks?.beforeChange ?? []), onCollection] } },
  ),
  globals: config.globals?.map((global) => ({ ...global, hooks: { ...global.hooks, beforeChange: [...(global.hooks?.beforeChange ?? []), onGlobal] } })),
})
