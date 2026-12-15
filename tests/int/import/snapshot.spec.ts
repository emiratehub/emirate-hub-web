import { createHash } from 'node:crypto'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, expect, it } from 'vitest'

import { type Manifest, type SanityDoc, takeSnapshot } from '../../../src/import/snapshot'
import { STOCK_PHOTOS } from '../../../src/import/stock-photos'

let dir: string
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'snapshot-'))
})
afterEach(() => rm(dir, { recursive: true, force: true }))

const asset = (id: string, name: string) => ({
  sha1hash: createHash('sha1').update(`bytes of https://cdn.example/${id}.png?dlRaw=true`).digest('hex'),
  _id: `image-${id}-10x10-png`,
  _type: 'sanity.imageAsset',
  url: `https://cdn.example/${id}.png`,
  originalFilename: name,
  extension: 'png',
})
const DOCS: SanityDoc[] = [
  { _id: 'hero', _type: 'emirateHomeHero', backgroundImages: [{ asset: { _ref: 'image-used-10x10-png' } }] },
  { _id: 'drafts.hero', _type: 'emirateHomeHero', title: 'Secret draft' },
  asset('used', 'used.png'),
  asset('unused', 'unused.png'),
]

/** A pretend Sanity and Unsplash. `broken` makes one address fail. */
const fakeFetch =
  ({ broken = '', calls = [] as string[], keys = [] as (string | null)[] } = {}) =>
  async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input)
    calls.push(url)
    keys.push(new Headers(init?.headers).get('authorization'))
    if (broken && url.includes(broken)) return new Response('gone', { status: 503 })
    if (url.includes('/data/query/')) return Response.json({ result: DOCS })
    return new Response(`bytes of ${url}`)
  }

const take = (options: { broken?: string; calls?: string[]; keys?: (string | null)[]; token?: string } = {}) =>
  takeSnapshot({
    token: options.token,
    out: path.join(dir, 'copy'),
    project: 'proj',
    dataset: 'production',
    fetch: fakeFetch(options) as typeof fetch,
    now: () => new Date('2026-12-15T10:00:00Z'),
  })

it('REQ-020: saves published items only, and the pictures they use', async () => {
  const manifest = await take()
  const saved = JSON.parse(await readFile(path.join(dir, 'copy', 'documents.json'), 'utf8')) as SanityDoc[]
  expect(saved.map((doc) => doc._id)).toEqual(['hero', 'image-used-10x10-png', 'image-unused-10x10-png'])
  expect(manifest.pictures).toMatchObject([{ id: 'image-used-10x10-png', originalFilename: 'used.png' }])
  expect(manifest.unusedPictures).toEqual([{ id: 'image-unused-10x10-png', originalFilename: 'unused.png' }])
  expect(await readdir(path.join(dir, 'copy', 'pictures'))).toEqual(['image-used-10x10-png.png'])
})

it('REQ-024: saves the stock photos the site shows', async () => {
  const manifest = await take()
  expect(manifest.stockPhotos.map((photo) => photo.id)).toEqual(STOCK_PHOTOS.map((photo) => photo.id))
  for (const photo of manifest.stockPhotos) {
    const data = await readFile(path.join(dir, 'copy', photo.file))
    expect(createHash('sha256').update(data).digest('hex')).toBe(photo.sha256)
  }
})

it('records where and when the copy was made, with a checksum for each file', async () => {
  await take()
  const manifest = JSON.parse(await readFile(path.join(dir, 'copy', 'manifest.json'), 'utf8')) as Manifest
  expect(manifest).toMatchObject({ takenAt: '2026-12-15T10:00:00.000Z', source: { project: 'proj' }, documents: 3 })
  const [picture] = manifest.pictures
  const data = await readFile(path.join(dir, 'copy', picture.file))
  expect(createHash('sha256').update(data).digest('hex')).toBe(picture.sha256)
})

it('only reads Sanity', async () => {
  const calls: string[] = []
  await take({ calls })
  expect(calls.every((url) => url.startsWith('https://'))).toBe(true)
  expect(calls[0]).toContain(encodeURIComponent('!(_id in path("drafts.**"))'))
})

it.each(['/data/query/', 'used.png', STOCK_PHOTOS[1].id])(
  'leaves nothing behind when "%s" fails to download',
  async (broken) => {
    await expect(take({ broken })).rejects.toThrow(/Could not download .* Nothing was saved\./)
    expect(await readdir(dir)).toEqual([])
  },
)

it('never writes into a folder that already exists', async () => {
  await take()
  await expect(take()).rejects.toThrow('already exists')
})

it('without a read key, saves the copies visitors see, and says so', async () => {
  const keys: (string | null)[] = []
  expect(await take({ keys })).toMatchObject({ originals: false })
  expect(keys.every((key) => key === null)).toBe(true)
})

it('with a read key, saves the original pictures and checks each one', async () => {
  const keys: (string | null)[] = []
  const calls: string[] = []
  expect(await take({ token: 'key', keys, calls })).toMatchObject({ originals: true })
  const picture = calls.findIndex((url) => url.includes('used.png'))
  expect(calls[picture]).toBe('https://cdn.example/used.png?dlRaw=true')
  expect(keys[picture]).toBe('Bearer key')
  // The key goes only to Sanity's picture addresses, never to Unsplash.
  expect(keys[calls.findIndex((url) => url.includes('unsplash'))]).toBeNull()
})

it("refuses a picture that doesn't match Sanity's record", async () => {
  DOCS[2] = { ...DOCS[2], sha1hash: 'f'.repeat(40) }
  await expect(take({ token: 'key' })).rejects.toThrow("doesn't match Sanity's record. Nothing was saved.")
  expect(await readdir(dir)).toEqual([])
  DOCS[2] = asset('used', 'used.png')
})
