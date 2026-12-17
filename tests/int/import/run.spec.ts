import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import type { CollectionSlug } from 'payload'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { buildItems } from '../../../src/import/build'
import { importItems, type Item, ref, runImport } from '../../../src/import/run'
import type { SanityDoc } from '../../../src/import/snapshot'
import { type Cms, startCms } from '../cms/helpers'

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
  for (const list of ['lead-statuses', 'import-records', 'action-log', 'categories'] as CollectionSlug[]) {
    await cms.payload.db.deleteMany({ collection: list, where: {} })
  }
})

const run = async (docs: SanityDoc[], options: { write?: boolean; database?: string } = {}) => {
  await writeFile(path.join(dir, 'documents.json'), JSON.stringify(docs))
  await writeFile(path.join(dir, 'manifest.json'), JSON.stringify({ pictures: [], stockPhotos: [] }))
  const database = options.database ?? cms.payload.db.connection.name
  return runImport(cms.payload, { from: dir, database, write: options.write ?? true, build: buildItems })
}
const statuses = async () =>
  (await cms.payload.find({ collection: 'lead-statuses', sort: 'position', limit: 0 })).docs.map((s) => ({
    id: s.id,
    title: s.title,
    webName: s.webName,
  }))
const count = async (collection: string) => (await cms.payload.db.count({ collection: collection as CollectionSlug })).totalDocs

it('REQ-021: running twice gives the same items, and the second run changes nothing', async () => {
  expect(await run(SNAPSHOT)).toMatchObject({ created: ['leadStatus:a', 'leadStatus:b', 'leadStatus:c'] })
  const first = await statuses()
  expect(first.map((s) => s.webName)).toEqual(['new', 'called', 'won'])
  const log = await count('action-log')

  const again = await run(SNAPSHOT)
  expect(again).toMatchObject({ created: [], updated: [], unchanged: ['leadStatus:a', 'leadStatus:b', 'leadStatus:c'] })
  expect(await statuses()).toEqual(first)
  expect(await count('action-log')).toBe(log)
})

it('REQ-021: the action log says the content import made them', async () => {
  await run(SNAPSHOT)
  const { docs } = await cms.payload.find({ collection: 'action-log', where: { area: { equals: 'Lead statuses' } } })
  expect(docs.length).toBe(3)
  expect(new Set(docs.map((entry) => entry.person))).toEqual(new Set(['Content import']))
})

it('REQ-021: a newer copy updates the same items', async () => {
  await run(SNAPSHOT)
  const before = await statuses()
  const changed = [SNAPSHOT[0], { ...SNAPSHOT[1], title: 'Called back & waiting "soon" — تم الاتصال' }, SNAPSHOT[2]]
  expect(await run(changed)).toMatchObject({ updated: ['leadStatus:b'], unchanged: ['leadStatus:a', 'leadStatus:c'] })
  const after = await statuses()
  expect(after.map((s) => s.id)).toEqual(before.map((s) => s.id))
  expect(after[1].title).toBe('Called back & waiting "soon" — تم الاتصال')
})

it('REQ-021: a failure halfway says where it stopped, and running again finishes without duplicates', async () => {
  const broken = [SNAPSHOT[0], { ...SNAPSHOT[1], title: '' }, SNAPSHOT[2]]
  const report = await run(broken)
  expect(report).toMatchObject({ created: ['leadStatus:a'], failed: { source: 'leadStatus:b' } })
  expect(report.failed?.error).toMatch(/title/i)
  expect(await count('lead-statuses')).toBe(1)
  expect(await count('import-records')).toBe(1)

  expect(await run(SNAPSHOT)).toMatchObject({ created: ['leadStatus:b', 'leadStatus:c'], unchanged: ['leadStatus:a'] })
  expect(await count('lead-statuses')).toBe(3)
})

it('REQ-021: an item someone made by hand with the same web name is reported, not overwritten', async () => {
  const data = { title: 'Mine', webName: 'called', position: 9, outcome: 'none' as const }
  const mine = await cms.payload.create({ collection: 'lead-statuses', data: data as never })
  const report = await run(SNAPSHOT)
  expect(report.clashes).toEqual([{ source: 'leadStatus:b', reason: expect.stringContaining('"called"') }])
  expect(report.created).toEqual(['leadStatus:a', 'leadStatus:c'])
  expect((await cms.payload.findByID({ collection: 'lead-statuses', id: mine.id })).title).toBe('Mine')
})

it('REQ-021: an imported item someone has changed since is reported, not overwritten', async () => {
  await run(SNAPSHOT)
  const [, called] = await statuses()
  await cms.payload.update({ collection: 'lead-statuses', id: called.id, data: { title: 'Edited by hand' } })
  const report = await run([SNAPSHOT[0], { ...SNAPSHOT[1], title: 'From Sanity' }, SNAPSHOT[2]])
  expect(report.clashes).toEqual([{ source: 'leadStatus:b', reason: expect.stringContaining('changed it in Payload') }])
  expect((await statuses())[1].title).toBe('Edited by hand')
})

it('REQ-022: a database name that does not match writes nothing, not even a log entry', async () => {
  await expect(run(SNAPSHOT, { database: 'emirate-hub' })).rejects.toThrow(/not "emirate-hub". Nothing was written/)
  for (const list of ['lead-statuses', 'import-records', 'action-log']) expect(await count(list)).toBe(0)
})

it('REQ-022: without --write it only reports what it would do', async () => {
  expect(await run(SNAPSHOT, { write: false })).toMatchObject({ written: false, created: ['leadStatus:a', 'leadStatus:b', 'leadStatus:c'] })
  for (const list of ['lead-statuses', 'import-records', 'action-log']) expect(await count(list)).toBe(0)
})

it('a field nobody listed stops the import before anything is written', async () => {
  await expect(run([...SNAPSHOT, status('d', 'x', 3, { newField: 1 })])).rejects.toThrow(/leadStatus\.newField/)
  expect(await count('lead-statuses')).toBe(0)
})

it('links to another imported item become its Payload ID, even in a dry run', async () => {
  const items: Item[] = [
    { source: 'cat', collection: 'categories', data: { title: 'Tax', webName: 'tax', position: 1 } },
    { source: 'needs-cat', collection: 'categories', data: { title: ref('cat') as never, webName: 'b', position: 2 } },
  ]
  expect(await importItems(cms.payload, items)).toMatchObject({ created: ['cat', 'needs-cat'] })
  const missing: Item = { source: 'x', collection: 'categories', data: { title: ref('nowhere') as never } }
  expect((await importItems(cms.payload, [missing])).failed?.error).toMatch(/needs nowhere/)
})

it('REQ-068: a written import refreshes the website before it finishes', async () => {
  const sent: string[] = []
  vi.stubEnv('REFRESH_SECRET', 'a-test-secret-for-refreshing-the-site')
  vi.stubGlobal('fetch', async (url: string) => {
    sent.push(url)
    return new Response(null, { status: 204 })
  })
  try {
    await writeFile(path.join(dir, 'documents.json'), '[]')
    await writeFile(path.join(dir, 'manifest.json'), JSON.stringify({ pictures: [], stockPhotos: [] }))
    const item: Item = { source: 'refresh-cat', collection: 'categories', data: { title: 'Refresh', webName: 'refresh', position: 9 } }
    await runImport(cms.payload, { from: dir, database: cms.payload.db.connection.name, write: true, build: () => [item] })
    expect(sent.length).toBeGreaterThan(0)
    expect(new Set(sent)).toEqual(new Set(['http://localhost:3000/site-refresh']))
  } finally {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  }
})
