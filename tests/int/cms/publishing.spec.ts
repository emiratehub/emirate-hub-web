import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { isAdmin, isStaff, publicOrStaff, publicPageOrStaff } from '../../../src/cms/access'
import { pageWithDrafts, withDrafts } from '../../../src/cms/publishing'
import { type Cms, startCms } from './helpers'

const PASSWORD = 'three camels at sunset'

let cms: Cms
let boss: Awaited<ReturnType<Cms['as']>>
let ed: typeof boss
let id: string

const title = { name: 'title', type: 'text', required: true } as const
const access = { create: isStaff, read: publicOrStaff, update: isStaff, delete: isAdmin }

beforeAll(async () => {
  cms = await startCms((config) => ({
    ...config,
    collections: [
      ...(config.collections ?? []),
      withDrafts({ slug: 'tips', admin: { useAsTitle: 'title' }, access, fields: [title] }),
      withDrafts({ slug: 'deals', access, fields: [title] }, { onlyAdminsUnpublish: true }),
    ],
    globals: [
      ...(config.globals ?? []),
      pageWithDrafts({
        slug: 'welcome',
        label: 'Welcome page',
        access: { read: publicPageOrStaff, update: isStaff },
        fields: [title, { name: 'text', type: 'text' }],
      }),
    ],
  }))
  for (const [name, role] of [['Boss', 'admin'], ['Ed', 'editor']] as const) {
    const data = { email: `${name.toLowerCase()}@example.com`, password: PASSWORD, name, role }
    await cms.payload.create({ collection: 'users', data })
  }
  boss = await cms.as('boss@example.com', PASSWORD)
  ed = await cms.as('ed@example.com', PASSWORD)
})
afterAll(() => cms?.stop())

const published = (text: string) => ({ title: text, _status: 'published' })
const draft = (text: string) => ({ title: text, _status: 'draft' })
const add = async (collection: string, data: object) =>
  (await ed('POST', `/${collection}`, data)).body.doc.id as string
const oldest = async (path: string) =>
  (await ed('GET', `${path}versions?sort=createdAt&limit=1${id ? `&where[parent][equals]=${id}` : ''}`)).body.docs[0].id
const publicTitle = async (path: string) => (await cms.call('GET', path)).body.title
const logged = async () => {
  const { docs } = await cms.payload.find({ collection: 'action-log', sort: 'createdAt', pagination: false })
  return docs
}

beforeEach(async () => {
  for (const collection of ['tips', 'deals'] as never[]) {
    await cms.payload.delete({ collection, where: { id: { exists: true } }, trash: true })
  }
  id = await add('tips', published('First'))
  await ed('PATCH', `/tips/${id}`, published('Second'))
  await ed('POST', '/globals/welcome', published('Hello'))
  await ed('POST', '/globals/welcome', published('Welcome'))
  await cms.payload.db.deleteMany({ collection: 'action-log', where: {} })
})

it('REQ-006: a stranger cannot get a draft by list, ID, search or ?draft=true', async () => {
  const hidden = await add('tips?draft=true', draft('Secret'))
  for (const query of ['', '?draft=true', '?where[title][equals]=Secret', '?draft=true&where[title][equals]=Secret']) {
    expect(JSON.stringify((await cms.call('GET', `/tips${query}`)).body)).not.toContain('Secret')
  }
  expect((await cms.call('GET', `/tips/${hidden}`)).status).toBe(404)
  expect((await cms.call('GET', `/tips/${hidden}?draft=true`)).status).toBe(404)
})

it('REQ-006: a stranger sees the published version while a newer draft exists', async () => {
  await ed('PATCH', `/tips/${id}?draft=true`, draft('Secret'))
  await ed('POST', '/globals/welcome?draft=true', draft('Secret'))
  for (const path of [`/tips/${id}`, '/globals/welcome']) {
    expect(await publicTitle(path)).toBe(path.startsWith('/tips') ? 'Second' : 'Welcome')
    expect(JSON.stringify((await cms.call('GET', `${path}?draft=true`)).body)).not.toContain('Secret')
  }
})

it('REQ-008: restoring an item brings it back as a draft', async () => {
  const version = await oldest('/tips/')
  const restored = await ed('POST', `/tips/versions/${version}`)
  expect(restored).toMatchObject({ status: 200, body: { title: 'First', _status: 'draft' } })
  expect(restored.body.message).toMatch(/draft/)
  expect(await publicTitle(`/tips/${id}`)).toBe('Second')
  expect((await ed('GET', `/tips/${id}?draft=true`)).body.title).toBe('First')
})

it('REQ-008: restoring a settings page brings it back as a draft', async () => {
  const all = (await ed('GET', '/globals/welcome/versions?sort=-createdAt&limit=2')).body.docs
  expect(all[1].version.title).toBe('Hello')
  const restored = await ed('POST', `/globals/welcome/versions/${all[1].id}`)
  expect(restored).toMatchObject({ status: 200, body: { title: 'Hello', _status: 'draft' } })
  expect(await publicTitle('/globals/welcome')).toBe('Welcome')
  expect((await ed('GET', '/globals/welcome?draft=true')).body.title).toBe('Hello')
})

it('REQ-008: a stranger cannot list or restore versions', async () => {
  for (const [path, version] of [
    ['/tips/versions', await oldest('/tips/')],
    ['/globals/welcome/versions', (await ed('GET', '/globals/welcome/versions')).body.docs[0].id],
  ]) {
    expect((await cms.call('GET', path)).status).toBe(403)
    expect((await cms.call('GET', `${path}/${version}`)).status).toBe(403)
    expect((await cms.call('POST', `${path}/${version}`)).status).toBe(403)
    expect((await ed('POST', `${path}/6b1fdcf29aab0a7d7a8b483e`)).status).toBe(404)
  }
})

it('a settings page cannot be unpublished', async () => {
  const res = await boss('POST', '/globals/welcome', { _status: 'draft' })
  expect(res.status).toBe(400)
  expect(res.body.errors[0].message).toMatch(/sections/)
  // Without a status, Payload uses the newest draft's.
  await ed('POST', '/globals/welcome?draft=true', draft('Secret'))
  expect((await ed('POST', '/globals/welcome', { text: 'Hi' })).status).toBe(400)
  expect(await publicTitle('/globals/welcome')).toBe('Welcome')
})

it('only an admin can unpublish where that rule is on, also in bulk', async () => {
  const [one, two] = [await add('deals', published('One')), await add('deals', published('Two'))]
  const unpublish = { _status: 'draft' }
  const refused = await ed('PATCH', `/deals/${one}`, unpublish)
  expect(refused.status).toBe(403)
  expect(refused.body.errors[0].message).toBe('Only an admin can take this off the website.')
  await ed('PATCH', '/deals?where[id][exists]=true', unpublish)
  await ed('PATCH', `/deals/${one}?draft=true`, draft('Secret'))
  expect((await ed('PATCH', `/deals/${one}`, {})).status).toBe(403)
  expect((await cms.call('GET', '/deals?sort=title')).body.docs.map((d: { title: string }) => d.title)).toEqual(['One', 'Two'])

  expect((await ed('PATCH', `/deals/${one}`, published('New'))).status).toBe(200)
  expect((await boss('PATCH', `/deals/${two}`, unpublish)).status).toBe(200)
  expect((await cms.call('GET', '/deals')).body.totalDocs).toBe(1)
  expect((await ed('PATCH', `/tips/${id}`, unpublish)).status).toBe(200)
})

it('REQ-050: a settings page logs draft saved, published and version restored', async () => {
  await ed('POST', '/globals/welcome?draft=true', { title: 'Next', _status: 'draft' })
  await ed('POST', '/globals/welcome', { text: 'Hi', _status: 'published' })
  const { docs } = (await ed('GET', '/globals/welcome/versions?sort=-createdAt&limit=3')).body
  await ed('POST', `/globals/welcome/versions/${docs[2].id}`)
  expect(await logged()).toMatchObject([
    { action: 'draft saved', area: 'Welcome page', person: 'Ed (ed@example.com)', fields: ['Title'] },
    { action: 'published', area: 'Welcome page', fields: ['Text'] },
    { action: 'version restored', area: 'Welcome page' },
  ])
})

it('REQ-050: a page saved without saying whether it is a draft is logged correctly', async () => {
  await ed('POST', '/globals/welcome', { text: 'Public' })
  expect((await cms.call('GET', '/globals/welcome')).body.text).toBe('Public')
  await ed('POST', '/globals/welcome?draft=true', { text: 'Hidden' })
  expect((await cms.call('GET', '/globals/welcome')).body.text).toBe('Public')
  expect((await logged()).map((e) => e.action)).toEqual(['published', 'draft saved'])
})

it('REQ-050: restoring an item is logged once, as a restored version', async () => {
  await ed('POST', `/tips/versions/${await oldest('/tips/')}`)
  expect(await logged()).toMatchObject([{ action: 'version restored', item: 'First', itemId: id, fields: ['Title'] }])
})
