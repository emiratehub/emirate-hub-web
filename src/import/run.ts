import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import {
  type CollectionSlug,
  commitTransaction,
  createLocalReq,
  type GlobalSlug,
  initTransaction,
  killTransaction,
  type Payload,
  type PayloadRequest,
} from 'payload'

import { refreshAll } from '../cms/refresh'
import { checkFields } from './fields'
import type { Copy } from './copy'
import type { Manifest, SanityDoc } from './snapshot'

/** REQ-021 and REQ-022 (ADR-0025): puts a saved copy of Sanity into Payload. */

export const IMPORTER = 'Content import'

/**
 * Who the import acts as. Payload doesn't pass its "skip the access rules" setting to the link
 * check on pages (Payload 3.96, `globals/operations/update.js`), so a picture link on a page is
 * refused when nobody is signed in. Acting as an admin passes that check. The action log names
 * "Content import", not this account, and nothing is saved under its ID.
 */
const IMPORT_ACCOUNT = { id: 'content-import', collection: 'users', role: 'admin', name: IMPORTER } as never

/** Stands for the Payload ID of another imported item, which may not exist yet. */
export type Ref = { $import: string }
export const ref = (source: string): Ref => ({ $import: source })

type Common = {
  /** Where it came from in Sanity, such as `leadStatus:<Sanity ID>`. Never changes. */
  source: string
  data: Record<string, unknown>
  /** For lists and pages with drafts. */
  status?: 'draft' | 'published'
  /** For a picture: the file in the saved copy. */
  file?: { path: string; name: string; sha256: string }
}
export type Item = Common & ({ collection: CollectionSlug } | { global: GlobalSlug })

export type Report = {
  written: boolean
  created: string[]
  updated: string[]
  unchanged: string[]
  /** Left alone, because someone made or changed it in Payload. */
  clashes: { source: string; reason: string }[]
  /** The first item that failed. The import stops there, and nothing after it is tried. */
  failed?: { source: string; error: string }
}

type ImportRecord = { id: string; source: string; itemId: string; fingerprint: string; importedAt: string; file?: string }
type Doc = { id: string; updatedAt?: string }

const RECORDS = 'import-records' as CollectionSlug
const NEW = 'not-yet-imported'

/** The same content always gives the same fingerprint, whatever order its keys are in. */
const fingerprint = (item: Item) => {
  const sorted = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(sorted)
      : value && typeof value === 'object'
        ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted((value as never)[key])]))
        : value
  return createHash('sha256').update(JSON.stringify(sorted({ data: item.data, status: item.status, file: item.file && { name: item.file.name, sha256: item.file.sha256 } }))).digest('hex')
}

const isRef = (value: unknown): value is Ref =>
  Boolean(value && typeof value === 'object' && typeof (value as Ref).$import === 'string')

const resolve = (value: unknown, idOf: (source: string) => string): unknown => {
  if (isRef(value)) return idOf(value.$import)
  if (Array.isArray(value)) return value.map((inner) => resolve(inner, idOf))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, resolve(inner, idOf)]))
  }
  return value
}

/** When Payload last saved the item, counting drafts. */
const lastSaved = async (payload: Payload, item: Item, id: string, req?: PayloadRequest) => {
  const times: (string | undefined)[] = []
  if ('global' in item) {
    times.push((await payload.db.findGlobal<never>({ slug: item.global, req }) as Doc | null)?.updatedAt)
    if (payload.config.globals.find((g) => g.slug === item.global)?.versions) {
      const { docs } = await payload.db.findGlobalVersions({ global: item.global, limit: 1, sort: '-updatedAt', req })
      times.push(docs[0]?.updatedAt)
    }
  } else {
    const where = { id: { equals: id } }
    const doc = await payload.db.findOne<Doc>({ collection: item.collection, where, req })
    if (!doc) return null
    times.push(doc.updatedAt)
    if (payload.collections[item.collection].config.versions) {
      const { docs } = await payload.db.findVersions({
        collection: item.collection,
        where: { parent: { equals: id } },
        limit: 1,
        sort: '-updatedAt',
        req,
      })
      times.push(docs[0]?.updatedAt)
    }
  }
  const known = times.filter((time): time is string => Boolean(time))
  return known.length ? known.sort().at(-1)! : null
}

/** What to do with one item, before anything is written. */
const decide = async (payload: Payload, item: Item, record: ImportRecord | undefined) => {
  const print = fingerprint(item)
  if (record) {
    if (record.fingerprint === print) return { action: 'unchanged' as const, print }
    const saved = await lastSaved(payload, item, record.itemId)
    if (!saved) return { action: 'clash' as const, print, reason: 'It was deleted in Payload.' }
    // Any save since, whatever the two computers' clocks say: this was Payload's own time of the import.
    if (new Date(saved).getTime() !== new Date(record.importedAt).getTime()) {
      return { action: 'clash' as const, print, reason: 'Someone changed it in Payload since the last import.' }
    }
    // Payload deletes the old file before it saves, so a failure then would break the picture.
    if (item.file && record.file && record.file !== item.file.sha256) {
      const reason = 'The picture file changed in Sanity. Upload the new file to this image by hand.'
      return { action: 'clash' as const, print, reason }
    }
    return { action: 'update' as const, print }
  }
  if ('global' in item) {
    if (await lastSaved(payload, item, '')) {
      return { action: 'clash' as const, print, reason: 'Someone already filled in this page in Payload.' }
    }
    return { action: 'create' as const, print }
  }
  const webName = item.data.webName
  if (typeof webName === 'string') {
    const where = { webName: { equals: webName } }
    if (await payload.db.findOne({ collection: item.collection, where })) {
      return { action: 'clash' as const, print, reason: `Someone made an item with the web name "${webName}" in Payload.` }
    }
  }
  return { action: 'create' as const, print }
}

/** Saves one item and its import record together, so neither is kept without the other. */
const write = async (
  payload: Payload,
  item: Item,
  data: Record<string, unknown>,
  record: ImportRecord | undefined,
  print: string,
) => {
  const req = await createLocalReq({ context: { actingAs: IMPORTER }, user: IMPORT_ACCOUNT }, payload)
  const inTransaction = await initTransaction(req)
  try {
    // Without one, an item could be saved and its record not, and the next run would call it hand-made.
    if (!inTransaction) {
      throw new Error("This database can't keep each item and its record together. It needs a replica set. Nothing was written.")
    }
    const where = { id: { equals: record?.itemId } }
    const isPublic =
      record && 'collection' in item && (await payload.db.findOne<Doc & { _status?: string }>({ collection: item.collection, where, req }))?._status === 'published'
    // Saving a draft leaves what visitors see, so switching an item off is an unpublish.
    const draft = item.status === 'draft' && !isPublic
    const full = item.status ? { ...data, _status: item.status } : data
    // Only a new picture gets its file. A changed file is reported instead (see `decide`).
    const file = !record && item.file ? await readPicture(item.file) : undefined
    let id: string
    if ('global' in item) {
      await payload.updateGlobal({ slug: item.global, data: full as never, draft, req, overrideAccess: true })
      id = item.global
    } else if (record) {
      const options = { collection: item.collection, id: record.itemId, data: full as never, draft, file, req }
      id = String((await payload.update({ ...options, overrideAccess: true })).id)
    } else {
      id = String((await payload.create({ collection: item.collection, data: full as never, draft, file, req })).id)
    }
    const importedAt = (await lastSaved(payload, item, id, req)) ?? new Date().toISOString()
    const list = 'global' in item ? item.global : item.collection
    const fields = { list, itemId: id, fingerprint: print, importedAt, file: item.file?.sha256 }
    if (record) {
      await payload.db.updateOne({ collection: RECORDS, id: record.id, data: fields, req })
    } else {
      await payload.db.create({ collection: RECORDS, data: { source: item.source, ...fields }, req })
    }
    await commitTransaction(req)
    return id
  } catch (error) {
    await killTransaction(req)
    throw error
  }
}

const TYPES: Record<string, string> = { '.avif': 'image/avif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }

const readPicture = async ({ path: file, name }: NonNullable<Item['file']>) => {
  const data = await readFile(file)
  return { data, name, size: data.length, mimetype: TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream' }
}

const messageOf = (error: unknown) => {
  const { message, data } = error as Error & { data?: { errors?: { path?: string; message: string }[] } }
  const details = data?.errors?.map((e) => (e.path ? `${e.path}: ${e.message}` : e.message)).join('; ')
  return details ? `${message} ${details}` : message
}

/**
 * Imports the items in order. Without `write`, only reports what it would do. Stops at the first
 * failure: everything before it is saved, and running again carries on from there.
 */
export const importItems = async (payload: Payload, items: Item[], { write: writing = false } = {}) => {
  const report: Report = { written: writing, created: [], updated: [], unchanged: [], clashes: [] }
  const { docs } = await payload.db.find<ImportRecord>({ collection: RECORDS, limit: 0, pagination: false })
  const records = new Map(docs.map((record) => [record.source, record]))
  const ids = new Map([...records].map(([source, record]) => [source, record.itemId]))

  for (const item of items) {
    try {
      const idOf = (source: string) => {
        const id = ids.get(source)
        if (!id) throw new Error(`It needs ${source}, which wasn't imported.`)
        return id
      }
      const data = resolve(item.data, idOf) as Record<string, unknown>
      const record = records.get(item.source)
      const decision = await decide(payload, item, record)
      if (decision.action === 'unchanged') report.unchanged.push(item.source)
      else if (decision.action === 'clash') report.clashes.push({ source: item.source, reason: decision.reason })
      else {
        const id = writing ? await write(payload, item, data, record, decision.print) : (record?.itemId ?? NEW)
        ids.set(item.source, id)
        ;(decision.action === 'create' ? report.created : report.updated).push(item.source)
      }
    } catch (error) {
      report.failed = { source: item.source, error: messageOf(error) }
      break
    }
  }
  return report
}

/** The database a `mongodb://` address names, read without connecting, or '' if it names none. */
export const databaseNameIn = (url: string) => /^mongodb:\/\/[^/]*\/([^?]*)/.exec(url.trim())?.[1] ?? ''

/** REQ-022: the database's name, typed by the person, must match the one Payload is connected to. */
export const checkDatabase = (payload: Payload, name: string) => {
  const actual = payload.db.connection.name
  if (actual !== name) {
    throw new Error(`This is connected to the database "${actual}", not "${name}". Nothing was written.`)
  }
}

/** Reads a saved copy, checks every field is accounted for, and imports it. */
export const runImport = async (
  payload: Payload,
  options: { from: string; database: string; write?: boolean; build: (copy: Copy) => Item[] },
) => {
  checkDatabase(payload, options.database)
  const read = async (file: string) => JSON.parse(await readFile(path.join(options.from, file), 'utf8')) as unknown
  const docs = (await read('documents.json')) as SanityDoc[]
  checkFields(docs)
  const copy = { folder: options.from, docs, manifest: (await read('manifest.json')) as Manifest }
  const report = await importItems(payload, options.build(copy), { write: options.write })
  // REQ-068 (C2): once every save is final, the saved copy is rewritten and the website is told.
  if (options.write) await refreshAll(payload)
  return report
}
