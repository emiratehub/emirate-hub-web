import { createHash } from 'node:crypto'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import type { CollectionSlug } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { buildItems } from '../../../src/import/build'
import { webNameFrom } from '../../../src/import/lists'
import { importItems, type Item, ref, runImport } from '../../../src/import/run'
import type { SanityDoc } from '../../../src/import/snapshot'
import { type Cms, startCms } from '../cms/helpers'

/** REQ-084: the ten import problems from #77. Items 1 and 10 are in tests/int/cms/in-use.spec.ts. */

const status = (id: string, slug: string, order: number, extra: object = {}): SanityDoc => ({
  _id: id,
  _type: 'leadStatus',
  title: slug.toUpperCase(),
  slug: { _type: 'slug', current: slug },
  order,
  outcome: 'none',
  isDefault: order === 0,
  isActive: true,
  ...{ color: '#F83A3A', bgColor: '#0284C726', borderColor: '#38BDF84D', textColor: '#FFFFFF' },
  ...extra,
})
const SNAPSHOT = [status('a', 'new', 0), status('b', 'called', 1), status('c', 'won', 2, { outcome: 'won' })]

let cms: Cms
let dir: string
beforeAll(async () => {
  cms = await startCms()
  dir = await mkdtemp(path.join(tmpdir(), 'import-'))
})
afterAll(async () => {
  await cms?.stop()
  await rm(dir, { recursive: true, force: true })
})
beforeEach(async () => {
  for (const list of ['lead-statuses', 'import-records', 'categories', 'posts', 'media'] as CollectionSlug[]) {
    await cms.payload.db.deleteMany({ collection: list, where: {} })
  }
})

const run = async (docs: SanityDoc[]) => {
  await writeFile(path.join(dir, 'documents.json'), JSON.stringify(docs))
  await writeFile(path.join(dir, 'manifest.json'), JSON.stringify({ pictures: [], stockPhotos: [] }))
  return runImport(cms.payload, { from: dir, database: cms.payload.db.connection.name, write: true, build: buildItems })
}
const statuses = async () =>
  (await cms.payload.find({ collection: 'lead-statuses', sort: 'position', limit: 0 })).docs.map((s) => [s.webName, s.isDefault])
const category = (source: string, webName: string, extra: object = {}): Item => ({
  source,
  collection: 'categories',
  data: { title: webName, webName, position: 1, ...extra },
})

it('REQ-084: #77-2 the import sets the default lead status only when there is none yet (Q43)', async () => {
  await cms.payload.create({ collection: 'lead-statuses', data: { title: 'Mine', webName: 'mine', position: 9, outcome: 'none', isDefault: true } as never })
  expect((await run(SNAPSHOT)).clashes).toEqual([])
  expect(await statuses()).toEqual([['new', false], ['called', false], ['won', false], ['mine', true]])
  // Nothing was switched behind the import's back, so a second run finds nothing changed by hand.
  expect(await run(SNAPSHOT)).toMatchObject({ clashes: [], unchanged: ['leadStatus:a', 'leadStatus:b', 'leadStatus:c'] })

  await cms.payload.db.deleteMany({ collection: 'lead-statuses', where: {} })
  await cms.payload.db.deleteMany({ collection: 'import-records', where: {} })
  await run(SNAPSHOT)
  expect(await statuses()).toEqual([['new', true], ['called', false], ['won', false]])
})

it('REQ-084: #77-3 web names use Payload\'s own rule, so an Arabic or long title imports', () => {
  expect(webNameFrom('Café Licence — Free Zone', 'k1')).toBe('cafe-licence-free-zone')
  expect(webNameFrom('عرض خاص', 'K1')).toBe('offer-k1')
  expect(webNameFrom('a'.repeat(80), 'k1')).toHaveLength(60)
})

it('REQ-084: #77-3 two items in one copy with the same web name are reported as a clash, even in a dry run', async () => {
  const items = [category('one', 'same'), category('two', 'same')]
  const expected = [{ source: 'two', reason: 'Another item in this copy, one, has the same web name "same".' }]
  expect((await importItems(cms.payload, items)).clashes).toEqual(expected)
  expect((await importItems(cms.payload, items, { write: true })).clashes).toEqual(expected)
})

it('REQ-084: #77-4 an item that needs a clashing item names the clash', async () => {
  await cms.payload.create({ collection: 'categories', data: { title: 'Hand', webName: 'tax', position: 1 } })
  const needs: Item = { source: 'needs-tax', collection: 'categories', data: { title: ref('tax-cat') as never, webName: 'x', position: 2 } }
  const report = await importItems(cms.payload, [category('tax-cat', 'tax'), needs])
  expect(report.failed?.error).toBe('It needs tax-cat, which wasn\'t imported: Someone made an item with the web name "tax" in Payload.')
})

it('REQ-084: #77-5 a lead status keeps Payload\'s web name, and the change is listed (Q44)', async () => {
  await run(SNAPSHOT)
  const renamed = [SNAPSHOT[0], status('b', 'called-back', 1, { title: 'CALLED BACK' }), SNAPSHOT[2]]
  const report = await run(renamed)
  expect(report.updated).toEqual(['leadStatus:b'])
  expect(report.notes).toEqual(['leadStatus:b: Sanity has the web name "called-back"; Payload keeps "called", which the CRM stores.'])
  const b = (await cms.payload.find({ collection: 'lead-statuses', where: { title: { equals: 'CALLED BACK' } } })).docs[0]
  expect(b.webName).toBe('called')
})

const picture = async (name: string, sha256?: string): Promise<Item> => {
  const file = path.join(dir, name)
  const data = await sharp({ create: { width: 4, height: 4, channels: 3, background: 'teal' } }).png().toBuffer()
  await writeFile(file, data)
  return {
    source: `picture:${name}`,
    collection: 'media',
    data: { alt: 'Teal' },
    file: { path: file, name, sha256: sha256 ?? createHash('sha256').update(data).digest('hex') },
  }
}

it('REQ-084: #77-6 a picture file that doesn\'t match its checksum stops the import before it is saved', async () => {
  const report = await importItems(cms.payload, [await picture('damaged.png', 'f'.repeat(64))], { write: true })
  expect(report.failed).toEqual({ source: 'picture:damaged.png', error: 'The file damaged.png doesn\'t match its checksum. Take a new copy of Sanity.' })
  expect((await cms.payload.db.count({ collection: 'media' })).totalDocs).toBe(0)
})

it('REQ-084: #77-7 items removed from Sanity since the last import are listed, and nothing is deleted (Q45)', async () => {
  await run(SNAPSHOT)
  const report = await run(SNAPSHOT.slice(0, 2))
  expect(report.removed).toEqual(['leadStatus:c'])
  expect((await statuses()).map(([webName]) => webName)).toEqual(['new', 'called', 'won'])
})

it('REQ-084: #77-8 a link to a binned or draft item is left out and listed (Q46)', async () => {
  const binned = category('binned-cat', 'binned')
  await importItems(cms.payload, [binned], { write: true })
  const [made] = (await cms.payload.find({ collection: 'categories', where: { webName: { equals: 'binned' } } })).docs
  await cms.payload.update({ collection: 'categories', id: made.id, data: { deletedAt: new Date().toISOString() } })

  const post: Item = { source: 'post', collection: 'posts', status: 'draft', data: { title: 'P', webName: 'p', category: ref('binned-cat') } }
  const report = await importItems(cms.payload, [binned, post], { write: true })
  expect(report.notes).toEqual(['post: left out its link to binned-cat, which is a draft or in the bin.'])
  const [saved] = (await cms.payload.find({ collection: 'posts', draft: true, where: { webName: { equals: 'p' } } })).docs
  expect(saved.category ?? null).toBeNull()
})

it('REQ-084: #77-9 a failed picture save removes its file', async () => {
  const mediaDir = cms.mediaDir
  const before = await readdir(mediaDir)
  const { db } = cms.payload
  const create = db.create.bind(db)
  const spy = vi.spyOn(db, 'create').mockImplementation(async (args) => {
    if (args.collection === 'import-records') {
      // #163: an editor uploads a picture while the import runs.
      await writeFile(path.join(mediaDir, 'editors-upload-1a2b3c4d.png'), 'x')
      throw new Error('The record could not be saved.')
    }
    return create(args)
  })
  try {
    const report = await importItems(cms.payload, [await picture('teal.png')], { write: true })
    expect(report.failed?.error).toBe('The record could not be saved.')
  } finally {
    spy.mockRestore()
  }
  // Only the import's own files are removed: the editor's upload stays.
  expect(await readdir(mediaDir)).toEqual([...before, 'editors-upload-1a2b3c4d.png'].sort())
  await rm(path.join(mediaDir, 'editors-upload-1a2b3c4d.png'))
  // The next run saves it cleanly: one picture, and no left-over files beside its own.
  await importItems(cms.payload, [await picture('teal.png')], { write: true })
  const { docs } = await cms.payload.find({ collection: 'media' })
  expect(docs).toHaveLength(1)
  const own = [docs[0].filename, ...Object.values(docs[0].sizes ?? {}).map((size) => size?.filename)].filter(Boolean)
  expect((await readdir(mediaDir)).filter((name) => !before.includes(name)).sort()).toEqual([...new Set(own)].sort())
})
