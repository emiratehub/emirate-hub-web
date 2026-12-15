import { createHash, randomUUID } from 'node:crypto'
import { mkdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { STOCK_PHOTOS, stockPhotoUrl } from './stock-photos'

export type SanityDoc = { _id: string; _type: string; [field: string]: unknown }
type Asset = SanityDoc & { url: string; originalFilename?: string; extension?: string; sha1hash?: string }

export type Manifest = {
  takenAt: string
  source: { project: string; dataset: string }
  documents: number
  /**
   * Without a read key, Sanity gives only the re-compressed copies visitors see. With one, the
   * original files, each checked against Sanity's own fingerprint.
   */
  originals: boolean
  pictures: { id: string; file: string; originalFilename?: string; sha256: string; bytes: number }[]
  stockPhotos: { id: string; file: string; sha256: string; bytes: number }[]
  /** ADR-0025 R5: kept in Sanity and the final archive, not in this copy. */
  unusedPictures: { id: string; originalFilename?: string }[]
}

type Options = {
  out: string
  project: string
  dataset: string
  /** A Sanity read key, only for downloading original pictures. */
  token?: string
  fetch?: typeof fetch
  now?: () => Date
}

const API_VERSION = 'v2024-03-01'
// The public address never returns drafts. Asking explicitly keeps it that way if a token is added.
const QUERY = '*[!(_id in path("drafts.**"))]'

const hash = (kind: 'sha1' | 'sha256', data: Uint8Array) => createHash(kind).update(data).digest('hex')

/** Every picture an item points to, wherever it is in the item. */
const usedPictureIds = (docs: SanityDoc[]) => {
  const used = new Set<string>()
  const walk = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === 'object') {
      const { _ref } = value as { _ref?: unknown }
      if (typeof _ref === 'string' && _ref.startsWith('image-')) used.add(_ref)
      Object.values(value).forEach(walk)
    }
  }
  docs.filter((doc) => doc._type !== 'sanity.imageAsset').forEach(walk)
  return used
}

/**
 * Saves Sanity's published content, and the pictures it uses, into `out`. It only reads Sanity.
 * Nothing is left behind if it fails, so a folder that exists is always complete.
 */
export const takeSnapshot = async ({
  out,
  project,
  dataset,
  token,
  fetch: get = fetch,
  now = () => new Date(),
}: Options) => {
  if (await stat(out).catch(() => null)) throw new Error(`${out} already exists. Choose a new folder.`)
  const download = async (url: string, what: string, init?: RequestInit) => {
    const res = await get(url, init).catch((error: Error) => ({ ok: false, status: error.message }) as const)
    if (!res.ok) throw new Error(`Could not download ${what} (${res.status}). Nothing was saved.`)
    return new Uint8Array(await (res as Response).arrayBuffer())
  }

  const address = `https://${project}.apicdn.sanity.io/${API_VERSION}/data/query/${dataset}?query=${encodeURIComponent(QUERY)}`
  const { result } = JSON.parse(new TextDecoder().decode(await download(address, 'the content'))) as {
    result: SanityDoc[]
  }
  const docs = result.filter((doc) => !doc._id.startsWith('drafts.'))
  const used = usedPictureIds(docs)
  const assets = docs.filter((doc): doc is Asset => doc._type === 'sanity.imageAsset')

  const work = `${out}.partial-${randomUUID()}`
  try {
    await mkdir(path.join(work, 'pictures'), { recursive: true })
    await mkdir(path.join(work, 'stock-photos'))
    const manifest: Manifest = {
      takenAt: now().toISOString(),
      source: { project, dataset },
      documents: docs.length,
      originals: Boolean(token),
      pictures: [],
      stockPhotos: [],
      unusedPictures: [],
    }
    for (const asset of assets) {
      if (!used.has(asset._id)) {
        manifest.unusedPictures.push({ id: asset._id, originalFilename: asset.originalFilename })
        continue
      }
      const what = `the picture ${asset.originalFilename ?? asset._id}`
      const data = token
        ? await download(`${asset.url}?dlRaw=true`, what, { headers: { authorization: `Bearer ${token}` } })
        : await download(asset.url, what)
      if (token && hash('sha1', data) !== asset.sha1hash) {
        throw new Error(`${what} doesn't match Sanity's record. Nothing was saved.`)
      }
      const file = `pictures/${asset._id}.${asset.extension ?? 'bin'}`
      await writeFile(path.join(work, file), data)
      manifest.pictures.push({
        id: asset._id,
        file,
        originalFilename: asset.originalFilename,
        sha256: hash('sha256', data),
        bytes: data.length,
      })
    }
    const missing = [...used].filter((id) => !assets.some((asset) => asset._id === id))
    if (missing.length) throw new Error(`These pictures are used but missing from Sanity: ${missing.join(', ')}`)
    for (const { id } of STOCK_PHOTOS) {
      const data = await download(stockPhotoUrl(id), `the stock photo ${id}`)
      const file = `stock-photos/${id}.jpg`
      await writeFile(path.join(work, file), data)
      manifest.stockPhotos.push({ id, file, sha256: hash('sha256', data), bytes: data.length })
    }
    await writeFile(path.join(work, 'documents.json'), JSON.stringify(docs, null, 2))
    await writeFile(path.join(work, 'manifest.json'), JSON.stringify(manifest, null, 2))
    await rename(work, out)
    return manifest
  } catch (error) {
    await rm(work, { recursive: true, force: true })
    throw error
  }
}
