import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { addAuthor, addPicture, addStaff, type Cms, paragraph, startCms, writing } from './helpers'

/** Nothing reaches the website without passing every check, whichever way it gets there. */
let cms: Cms
let boss: Awaited<ReturnType<typeof addStaff>>['boss']
let ed: typeof boss
let image: string
let category: string
let author: string

const now = () => new Date().toISOString()
const words = (text: string) => ({ type: 'text', version: 1, text, format: 0, mode: 'normal', style: '', detail: 0 })
const link = (fields: object) =>
  paragraph({ type: 'link', version: 3, id: 'b'.repeat(24), format: '', indent: 0, direction: 'ltr', fields, children: [words('here')] })
const pictureNode = (value: string) =>
  ({ type: 'upload', version: 3, format: '', id: 'a'.repeat(24), relationTo: 'media', value, fields: {} })
const unsafe = writing('Look', link({ linkType: 'custom', url: 'javascript:alert(1)', newTab: false }))
const post = (changes: object = {}) => ({
  ...{ title: 'How to start', excerpt: 'First steps', category, author, image },
  ...{ content: writing('Read this.'), _status: 'published', ...changes },
})
const add = async (list: string, data: object, query = '') => {
  const { body } = await ed('POST', `/${list}${query}`, data)
  if (!body.doc) throw new Error(JSON.stringify(body))
  return body.doc.id as string
}
const draft = (list: string, data: object) => add(list, { ...data, _status: 'draft' }, '?draft=true')
const isPublic = async (path: string) => (await cms.call('GET', path)).status === 200
const restore = (id: string, data: object = {}) => ed('PATCH', `/posts/${id}?trash=true`, { deletedAt: null, ...data })

beforeAll(async () => {
  cms = await startCms()
  author = await addAuthor(cms)
  ;({ boss, ed } = await addStaff(cms))
  category = await add('categories', { title: 'Tax', position: 1 })
})
afterAll(() => cms?.stop())
beforeEach(async () => {
  for (const collection of ['posts', 'services'] as const) await cms.payload.db.deleteMany({ collection, where: {} })
  image = await addPicture(cms)
})

it('REQ-006: an unfinished or unsafe draft cannot go public through a Payload shortcut', async () => {
  for (const data of [{}, post({ content: unsafe })]) {
    const id = await draft('posts', data)
    for (const query of ['', '?unpublishAllLocales=true', '?draft=true&unpublishAllLocales=true', '?publishAllLocales=true']) {
      expect((await ed('PATCH', `/posts/${id}${query}`, { _status: 'published' })).status, query).toBe(400)
    }
    expect((await ed('PATCH', `/posts/${id}`, { _status: 'published', deletedAt: now() })).status).toBe(400)
    await ed('PATCH', `/posts?where[id][equals]=${id}&unpublishAllLocales=true`, { _status: 'published' })
    expect(await isPublic(`/posts/${id}`)).toBe(false)
  }
  await ed('POST', '/globals/home?draft=true', { hero: { highlight: 'Unfinished' }, _status: 'draft' })
  expect((await ed('POST', '/globals/home?unpublishAllLocales=true', { _status: 'published' })).status).toBe(400)
  expect(JSON.stringify((await cms.call('GET', '/globals/home')).body)).not.toContain('Unfinished')
})

it('REQ-006: something restored from the bin comes back as a draft, unless it passes the checks', async () => {
  const id = await add('posts', post())
  expect((await ed('PATCH', `/posts/${id}`, { deletedAt: now() })).status).toBe(200)
  expect((await ed('PATCH', `/media/${image}`, { deletedAt: now() })).status).toBe(200)
  expect((await restore(id, { _status: 'published' })).status).toBe(400)
  await cms.payload.db.deleteMany({ collection: 'action-log', where: {} })
  expect((await restore(id)).status).toBe(200)
  expect(await isPublic(`/posts/${id}`)).toBe(false)
  expect((await boss('GET', '/action-log')).body.docs).toMatchObject([{ action: 'restored' }])
  expect((await ed('PATCH', `/posts/${id}`, { _status: 'published' })).status).toBe(400)
  expect((await ed('PATCH', `/posts/${id}`, { image: await addPicture(cms), _status: 'published' })).status).toBe(200)
})

it('something can be restored and published in one step', async () => {
  const id = await add('posts', post())
  await ed('PATCH', `/posts/${id}`, { deletedAt: now() })
  expect((await restore(id, { _status: 'published' })).status).toBe(200)
  expect(await isPublic(`/posts/${id}`)).toBe(true)
  expect((await boss('GET', '/action-log?limit=2&sort=-createdAt')).body.docs.map((d: { action: string }) => d.action).sort())
    .toEqual(['published', 'restored'])
})

it('an editor can restore a binned service as a draft', async () => {
  const id = await add('services', { title: 'Deal', type: 'offer', position: 1, _status: 'published' })
  expect((await boss('PATCH', `/services/${id}`, { deletedAt: now() })).status).toBe(200)
  expect((await ed('PATCH', `/services/${id}?trash=true`, { deletedAt: null })).status).toBe(200)
  expect(await isPublic(`/services/${id}`)).toBe(false)
})

it('a draft save cannot bin something', async () => {
  const id = await add('posts', post())
  expect((await ed('PATCH', `/posts/${id}?draft=true`, { deletedAt: now() })).status).toBe(400)
  expect((await ed('GET', `/posts/${id}?draft=true`)).status).toBe(200)
})

it('a picture in the bin cannot go public again inside the text', async () => {
  const id = await add('posts', post({ content: writing('Look', pictureNode(image)), image: await addPicture(cms) }))
  await ed('PATCH', `/posts/${id}`, { content: writing('No picture'), _status: 'published' })
  expect((await ed('PATCH', `/media/${image}`, { deletedAt: now() })).status).toBe(200)
  const { docs } = (await ed('GET', `/posts/versions?where[parent][equals]=${id}&sort=createdAt`)).body
  expect((await ed('POST', `/posts/versions/${docs[0].id}`)).status).toBe(200)
  const { status, body } = await ed('PATCH', `/posts/${id}`, { _status: 'published' })
  expect(status).toBe(400)
  expect(body.errors[0].message).toBe("The text has a picture that's in the bin or deleted. Remove it or pick another.")
})

it('the text can link only to what visitors can open', async () => {
  const service = await draft('services', { title: 'Deal', type: 'offer', position: 1 })
  const content = writing('See', link({ linkType: 'internal', doc: { relationTo: 'services', value: service }, newTab: false }))
  const { status, body } = await ed('POST', '/posts', post({ content }))
  expect(status).toBe(400)
  expect(body.errors[0].message).toBe("The text links to a page that isn't published. Publish that page first, or remove the link.")
  expect((await ed('POST', '/posts?draft=true', post({ content, _status: 'draft' }))).status).toBe(201)
  await ed('PATCH', `/services/${service}`, { _status: 'published' })
  expect((await ed('POST', '/posts', post({ title: 'Second', content }))).status).toBe(201)
})

it('a post can link to itself', async () => {
  const id = await draft('posts', post())
  const content = writing('See', link({ linkType: 'internal', doc: { relationTo: 'posts', value: id }, newTab: false }))
  expect((await ed('PATCH', `/posts/${id}`, { content, _status: 'published' })).status).toBe(200)
})

it('REQ-004: an editor can finish a service that was saved without a title', async () => {
  for (const changes of [{ title: 'Late title' }, { title: 'Other', webName: 'my-name' }]) {
    const id = await draft('services', { type: 'offer', position: 1 })
    const { status, body } = await ed('PATCH', `/services/${id}`, { ...changes, _status: 'published' })
    expect(status, JSON.stringify(body)).toBe(200)
    const name = changes.webName ?? 'late-title'
    expect(body.doc.webName).toBe(name)
    // Now it has one, only an admin can change it.
    await ed('PATCH', `/services/${id}`, { webName: 'changed' })
    expect((await ed('GET', `/services/${id}`)).body.webName).toBe(name)
  }
})

it('copies get valid web names of their own, even a second copy', async () => {
  const title = `${'a'.repeat(51)} bcdefgh`
  const id = await add('services', { title, type: 'offer', position: 1, _status: 'published' })
  const names = []
  for (let n = 0; n < 3; n++) {
    const { status, body } = await ed('POST', `/services/${id}/duplicate`, {})
    expect(status, JSON.stringify(body)).toBeLessThan(300)
    names.push(body.doc.webName)
    expect((await ed('PATCH', `/services/${body.doc.id}`, { _status: 'published' })).status).toBe(200)
  }
  const start = 'a'.repeat(51)
  expect(names).toEqual([`${start}-copy`, `${start}-copy-2`, `${start}-copy-3`])
})

it('two drafts whose titles have no English letters can both be saved', async () => {
  await draft('posts', { title: 'ضريبة' })
  await draft('posts', { title: 'تأشيرة' })
})

it('a database problem while starting a save leaves no session open', async () => {
  const { db } = cms.payload
  const collection = vi.spyOn(db.connection, 'collection').mockImplementation(() => {
    throw new Error('database away')
  })
  const before = Object.keys(db.sessions).length
  await expect(db.beginTransaction()).rejects.toThrow('database away')
  collection.mockRestore()
  expect(Object.keys(db.sessions)).toHaveLength(before)
})

it('REQ-050: a change made while binning is still recorded', async () => {
  const id = await add('posts', post())
  await cms.payload.db.deleteMany({ collection: 'action-log', where: {} })
  expect((await ed('PATCH', `/posts/${id}`, { deletedAt: now(), title: 'Other' })).status).toBe(200)
  const { docs } = (await boss('GET', '/action-log?sort=action')).body
  expect(docs).toMatchObject([{ action: 'binned' }, { action: 'changed', fields: ['Title'] }])
})
