import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { addStaff, type Cms, startCms } from './helpers'

type Status = { id: string; title: string; isDefault: boolean; webName: string }

let cms: Cms
let boss: Awaited<ReturnType<typeof addStaff>>['boss']
let ed: typeof boss
let statuses: Status[]

beforeAll(async () => {
  cms = await startCms()
  ;({ boss, ed } = await addStaff(cms))
})
afterAll(() => cms?.stop())

const all = async () => (await boss('GET', '/lead-statuses')).body.docs as Status[]
const defaults = async () => (await all()).filter((s) => s.isDefault).map((s) => s.title)
const change = (title: string, data: object) =>
  boss('PATCH', `/lead-statuses/${statuses.find((s) => s.title === title)!.id}`, data)

beforeEach(async () => {
  await cms.payload.db.deleteMany({ collection: 'lead-statuses', where: {} })
  // The same set as today's.
  for (const [i, title] of ['Not answering', 'Contacted', 'Nurturing', 'Converted', 'Closed'].entries()) {
    const outcome = title === 'Closed' ? 'won' : 'none'
    const colours = { main: '#f83a3a', background: '#0284C726', border: '#38BDF84D', text: '#FFFFFF' }
    const res = await boss('POST', '/lead-statuses', { title, position: i + 1, outcome, colours })
    expect(res.status).toBe(201)
  }
  statuses = await all()
})

it('REQ-003: an editor or stranger cannot read or change statuses', async () => {
  const path = `/lead-statuses/${statuses[0].id}`
  for (const call of [ed, cms.call]) {
    for (const [method, where, data] of [
      ['GET', '/lead-statuses'],
      ['GET', path],
      ['GET', '/lead-statuses/versions'],
      ['POST', '/lead-statuses', { title: 'New', position: 9 }],
      ['PATCH', path, { title: 'New' }],
      ['DELETE', path],
    ] as const) {
      expect((await call(method, where, data)).status, `${method} ${where}`).toBe(403)
    }
  }
})

it('REQ-042: the first status becomes the default, and keeps its web name', async () => {
  expect(await defaults()).toEqual(['Not answering'])
  expect(statuses[0]).toMatchObject({ webName: 'not-answering', colours: { main: '#F83A3A' } })
})

it('REQ-042: making another the default clears the old one', async () => {
  expect((await change('Contacted', { isDefault: true })).status).toBe(200)
  expect(await defaults()).toEqual(['Contacted'])
  expect((await boss('POST', '/lead-statuses', { title: 'New', position: 6, isDefault: true })).status).toBe(201)
  expect(await defaults()).toEqual(['New'])
  await boss('PATCH', '/lead-statuses?where[id][exists]=true', { isDefault: true })
  expect(await defaults()).toHaveLength(1)
})

it('REQ-042: the default cannot be unticked or switched off', async () => {
  for (const data of [{ isDefault: false }, { isDefault: null }, { isActive: false }]) {
    const res = await change('Not answering', data)
    expect(res.status).toBe(400)
    expect(res.body.errors[0].message).toMatch(/default/)
  }
  expect((await change('Contacted', { isActive: false })).status).toBe(200)
  expect((await change('Contacted', { isDefault: true })).status).toBe(400)
  expect(await defaults()).toEqual(['Not answering'])
})

it('REQ-042: nobody can delete a status, one at a time or in bulk', async () => {
  expect((await boss('DELETE', `/lead-statuses/${statuses[1].id}`)).status).toBe(403)
  expect((await boss('DELETE', '/lead-statuses?where[id][exists]=true')).status).toBe(403)
  expect(await all()).toHaveLength(5)
})

it('REQ-042: a web name cannot change once saved', async () => {
  expect((await change('Contacted', { title: 'Called', webName: 'called' })).status).toBe(200)
  expect((await all())[1]).toMatchObject({ title: 'Called', webName: 'contacted' })
})

it('REQ-042: admins setting different defaults at once leave exactly one', async () => {
  for (let i = 0; i < 5; i++) {
    const results = await Promise.all(
      ['Contacted', 'Nurturing', 'Converted'].map((title) => change(title, { isDefault: true })),
    )
    expect(results.some((r) => r.status === 200)).toBe(true)
    expect(await defaults()).toHaveLength(1)
    await change('Closed', { isDefault: true })
  }
})

it('REQ-042: the first statuses saved at once still leave one default', async () => {
  await cms.payload.db.deleteMany({ collection: 'lead-statuses', where: {} })
  await Promise.all(['One', 'Two', 'Three'].map((title) => boss('POST', '/lead-statuses', { title, position: 1 })))
  expect(await defaults()).toHaveLength(1)
})

it('REQ-042: restoring an old version leaves exactly one default', async () => {
  const [first, second] = statuses
  await change('Contacted', { isDefault: true })
  await change('Not answering', { title: 'No answer' })
  const oldest = async (id: string) =>
    (await boss('GET', `/lead-statuses/versions?where[parent][equals]=${id}&sort=createdAt`)).body.docs[0].id
  // This version was the default back then.
  expect((await boss('POST', `/lead-statuses/versions/${await oldest(first.id)}`)).status).toBe(200)
  expect((await all())[0]).toMatchObject({ title: 'Not answering', isDefault: false })
  // And this one wasn't, but is now.
  expect((await boss('POST', `/lead-statuses/versions/${await oldest(second.id)}`)).status).toBe(200)
  expect(await defaults()).toEqual(['Contacted'])
})

it('REQ-042: duplicating the default does not move it', async () => {
  const res = await boss('POST', `/lead-statuses/${statuses[0].id}/duplicate`, {})
  expect(res.body.doc).toMatchObject({ isDefault: false, webName: 'not-answering-copy' })
  expect(await defaults()).toEqual(['Not answering'])
})

it.each(['red', '#12', '#GGGGGG', 'url(x)', '#12345'])('refuses the colour "%s"', async (main) => {
  expect((await change('Contacted', { colours: { main } })).status).toBe(400)
})

it('REQ-050: when another status becomes the default, the action log also names the one that lost it', async () => {
  const before = new Date().toISOString()
  expect((await change('Contacted', { isDefault: true })).status).toBe(200)
  const { docs } = await cms.payload.find({ collection: 'action-log', where: { createdAt: { greater_than_equal: before } }, pagination: false })
  expect(docs).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ action: 'changed', area: 'Lead statuses', item: 'Not answering', fields: ['Default for new enquiries'] }),
      expect.objectContaining({ action: 'changed', area: 'Lead statuses', item: 'Contacted' }),
    ]),
  )
})
