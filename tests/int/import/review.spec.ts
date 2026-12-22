import { createHash } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { databaseNameIn, importItems, type Item } from '../../../src/import/run'
import { type Cms, startCms } from '../cms/helpers'

/** Fixes from the Phase 3 review. */

let cms: Cms
let dir: string
beforeAll(async () => {
  cms = await startCms()
  dir = await mkdtemp(path.join(tmpdir(), 'review-'))
})
afterAll(async () => {
  await cms?.stop()
  await rm(dir, { recursive: true, force: true })
})
beforeEach(async () => {
  for (const list of ['services', 'media', 'import-records', 'lead-statuses'] as const) {
    await cms.payload.db.deleteMany({ collection: list, where: {} })
  }
})

const offer = (status: 'draft' | 'published'): Item => ({
  source: 'offer:x',
  collection: 'services',
  status,
  data: { title: 'Offer', webName: 'offer-x', type: 'offer', position: 1 },
})
const write = (items: Item[]) => importItems(cms.payload, items, { write: true })

it('REQ-021: a service Sanity switched off is taken off the website on the next import', async () => {
  expect(await write([offer('published')])).toMatchObject({ created: ['offer:x'] })
  const { docs } = await cms.payload.find({ collection: 'services' })
  expect((await cms.call('GET', `/services/${docs[0].id}`)).status).toBe(200)
  expect(await write([offer('draft')])).toMatchObject({ updated: ['offer:x'] })
  expect((await cms.call('GET', `/services/${docs[0].id}`)).status).not.toBe(200)
})

const picture = async (colour: string, alt = 'A red square'): Promise<Item> => {
  const file = path.join(dir, `${colour.slice(1)}.png`)
  const data = await sharp({ create: { width: 8, height: 8, channels: 3, background: colour } }).png().toBuffer()
  await writeFile(file, data)
  // REQ-084 (#77-6): the real checksum, which the import checks.
  const sha256 = createHash('sha256').update(data).digest('hex')
  return { source: 'picture:p', collection: 'media', data: { alt }, file: { path: file, name: 'square.png', sha256 } }
}
const media = async () => (await cms.payload.find({ collection: 'media' })).docs

it('REQ-024: a new description updates the picture without touching its file', async () => {
  await write([await picture('#ff0000')])
  const [before] = await media()
  expect(await write([await picture('#ff0000', 'A bright red square')])).toMatchObject({ updated: ['picture:p'] })
  const [after] = await media()
  expect(after).toMatchObject({ alt: 'A bright red square', filename: before.filename })
  expect((await cms.request(`/api/media/file/${before.filename}`)).status).toBe(200)
})

it('REQ-024: a changed picture file is reported, and the picture on the website stays', async () => {
  await write([await picture('#ff0000')])
  const [before] = await media()
  const report = await write([await picture('#00ff00')])
  expect(report.clashes).toEqual([{ source: 'picture:p', reason: expect.stringContaining('file changed') }])
  expect((await media())[0].filename).toBe(before.filename)
  expect((await cms.request(`/api/media/file/${before.filename}`)).status).toBe(200)
})

it('REQ-021: a database that cannot do transactions is refused before anything is written', async () => {
  const { db } = cms.payload
  const begin = db.beginTransaction
  db.beginTransaction = async () => null
  try {
    const report = await write([offer('published')])
    expect(report.failed?.error).toMatch(/can't keep each item and its record together/)
    expect((await cms.payload.db.count({ collection: 'services' })).totalDocs).toBe(0)
  } finally {
    db.beginTransaction = begin
  }
})

it('REQ-021: a hand edit is noticed even if the importing computer\'s clock was ahead', async () => {
  const status: Item = {
    source: 'ls:a',
    collection: 'lead-statuses',
    data: { title: 'New', webName: 'new', position: 1, outcome: 'none', colours: { main: '#000000', background: '#000000', border: '#000000', text: '#000000' } },
  }
  await write([status])
  const later = new Date(Date.now() + 3 * 60_000).toISOString()
  await cms.payload.db.updateMany({ collection: 'import-records', where: {}, data: { importedAt: later } })
  const [made] = (await cms.payload.find({ collection: 'lead-statuses' })).docs
  await cms.payload.update({ collection: 'lead-statuses', id: made.id, data: { title: 'Edited by hand' } })
  const report = await write([{ ...status, data: { ...status.data, title: 'From Sanity' } }])
  expect(report.clashes).toEqual([{ source: 'ls:a', reason: expect.stringContaining('changed it in Payload') }])
})

it('REQ-022: the database name is read from the address before connecting', () => {
  expect(databaseNameIn('mongodb://127.0.0.1:27018/emirate-hub?replicaSet=rs0')).toBe('emirate-hub')
  expect(databaseNameIn('mongodb://a:1,b:2/emirate-hub-rehearsal')).toBe('emirate-hub-rehearsal')
  expect(databaseNameIn('mongodb://127.0.0.1:27018')).toBe('')
  expect(databaseNameIn('mongodb+srv://user:pass@emirate-hub.flwaime.mongodb.net/emirate-hub-web?retryWrites=true')).toBe('emirate-hub-web')
  expect(databaseNameIn('mongodb+srv://user:pass@emirate-hub.flwaime.mongodb.net/?retryWrites=true')).toBe('')
})
