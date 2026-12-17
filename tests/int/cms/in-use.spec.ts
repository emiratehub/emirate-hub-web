import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { addAuthor, addPicture, addStaff, type Cms, startCms, writing } from './helpers'

let cms: Cms
let boss: Awaited<ReturnType<typeof addStaff>>['boss']
let ed: typeof boss
let image: string
let category: string
let author: string

const now = () => new Date().toISOString()
const bin = (list: string, id: string) => ed('PATCH', `/${list}/${id}`, { deletedAt: now() })
const add = async (list: string, data: object, query = '') => {
  const { body } = await boss('POST', `/${list}${query}`, data)
  if (!body.doc) throw new Error(JSON.stringify(body))
  return body.doc.id as string
}
const draftPost = (data: object = {}) =>
  add('posts', { title: 'How to start', ...data, _status: 'draft' }, '?draft=true')
const publishedPost = async (data: object = {}) =>
  add('posts', {
    ...{ title: 'How to start', excerpt: 'First steps', category, author },
    ...{ image: await addPicture(cms), content: writing('Read this.') },
    ...data,
    _status: 'published',
  })
const offer = (title = 'Visa offer') =>
  add('services', { title, type: 'offer', position: 1, _status: 'published' })
const homeDraft = (data: object) =>
  ed('POST', '/globals/home?draft=true', { ...data, _status: 'draft' })

/** Sets the services in the published footer, skipping the page's other required boxes. */
const footer = async (footerServices: string[]) => {
  const { db } = cms.payload
  const save = (await db.findGlobal({ slug: 'header-footer' })) ? db.updateGlobal : db.createGlobal
  await save.call(db, { slug: 'header-footer', data: { footerServices } })
}

const refused = async (list: string, id: string, place: string) => {
  const res = await bin(list, id)
  expect(res.status).toBe(409)
  expect(res.body.errors[0].message).toBe(`This is still used in: ${place}. Remove it there first.`)
  expect((await boss('GET', `/${list}/${id}`)).body.deletedAt).toBeFalsy()
}

beforeAll(async () => {
  cms = await startCms()
  author = await addAuthor(cms)
  ;({ boss, ed } = await addStaff(cms))
  category = await add('categories', { title: 'Tax', position: 1 })
})
afterAll(() => cms?.stop())
beforeEach(async () => {
  await cms.payload.db.deleteMany({ collection: 'posts', where: {} })
  await homeDraft({ hero: { images: [], service: null }, pricing: { cards: [] }, seo: { shareImage: null } })
  await footer([])
  image = await addPicture(cms)
})

it('a picture nobody uses can be binned', async () => {
  expect((await bin('media', image)).status).toBe(200)
})

it('a picture in a picture field cannot be binned', async () => {
  await publishedPost({ image })
  await refused('media', image, 'Posts: How to start')
})

it('a picture in a writing box cannot be binned', async () => {
  const node = { type: 'upload', version: 3, format: '', id: 'a'.repeat(24), relationTo: 'media', value: image, fields: {} }
  await publishedPost({ content: writing('Look:', node) })
  await refused('media', image, 'Posts: How to start')
})

it('a picture in a page section cannot be binned', async () => {
  expect((await homeDraft({ hero: { images: [image] } })).status).toBe(200)
  await refused('media', image, 'Home page')
})

it('a service picked for a price card cannot be binned or deleted', async () => {
  const id = await offer()
  expect((await homeDraft({ pricing: { cards: [{ title: 'Card', service: id }] } })).status).toBe(200)
  const res = await boss('PATCH', `/services/${id}`, { deletedAt: now() })
  expect(res.body.errors[0].message).toContain('Home page')
  expect((await boss('DELETE', `/services/${id}`)).status).toBe(409)
  expect((await boss('GET', `/services/${id}`)).status).toBe(200)
})

it('ADR-0025 R9: a service a published page uses cannot be unpublished', async () => {
  const id = await offer('Footer offer')
  await footer([id])
  const res = await boss('PATCH', `/services/${id}`, { _status: 'draft' })
  expect(res.status).toBe(409)
  expect(res.body.errors[0].message).toBe('This is still used in: Header and footer. Remove it there first.')
  expect((await cms.call('GET', `/services/${id}`)).status).toBe(200)
  // Saving a draft of it, or changing it, still works.
  expect((await boss('PATCH', `/services/${id}?draft=true`, { title: 'New', _status: 'draft' })).status).toBe(200)
})

it('ADR-0025 R9: a service used only in a page draft can be unpublished', async () => {
  const id = await offer('Draft-only offer')
  expect((await homeDraft({ pricing: { cards: [{ title: 'Card', service: id }] } })).status).toBe(200)
  const res = await boss('PATCH', `/services/${id}`, { _status: 'draft' })
  expect(res.status, JSON.stringify(res.body)).toBe(200)
})

it('REQ-084: #77-1 a never-published draft that links to a service does not stop unpublishing it (Q42)', async () => {
  const id = await offer('Linked offer')
  // A post that was never published, linking to the service in its text.
  await draftPost({ content: writing('See', { type: 'link', version: 3, fields: { linkType: 'internal', doc: { relationTo: 'services', value: id } }, children: [{ type: 'text', version: 1, text: 'this' }] }) })
  const res = await boss('PATCH', `/services/${id}`, { _status: 'draft' })
  expect(res.status, JSON.stringify(res.body)).toBe(200)
})

it('REQ-084: #77-10 a post the published home page uses cannot be unpublished (Q47)', async () => {
  const post = await publishedPost({ title: 'Picked post' })
  const { db } = cms.payload
  const home = async (posts: string[]) => {
    const save = (await db.findGlobal({ slug: 'home' })) ? db.updateGlobal : db.createGlobal
    await save.call(db, { slug: 'home', data: { _status: 'published', blog: { shown: true, posts } } })
  }
  await home([post])
  const res = await ed('PATCH', `/posts/${post}`, { _status: 'draft' })
  expect(res.status).toBe(409)
  expect(res.body.errors[0].message).toBe('This is still used in: Home page. Remove it there first.')
  await home([])
  const after = await ed('PATCH', `/posts/${post}`, { _status: 'draft' })
  expect(after.status, JSON.stringify(after.body)).toBe(200)
})

it('a category with posts cannot be binned', async () => {
  await publishedPost()
  await refused('categories', category, 'Posts: How to start')
})

it('a picture used only in a newer draft, or only in the public version, cannot be binned', async () => {
  const id = await publishedPost({ image })
  const other = await addPicture(cms)
  await ed('PATCH', `/posts/${id}?draft=true`, { image: other, _status: 'draft' })
  await refused('media', image, 'Posts: How to start')
  await refused('media', other, 'Posts: How to start')
})

it('settings pages count too', async () => {
  const seo = { siteName: 'X', defaultTitle: 'X', defaultDescription: 'X' }
  expect((await boss('POST', '/globals/search-tracking', { ...seo, defaultShareImage: image })).status).toBe(200)
  await refused('media', image, 'Search and tracking')
  await boss('POST', '/globals/search-tracking', { defaultShareImage: null })
  expect((await bin('media', image)).status).toBe(200)
})

it('binning several at once keeps those in use and bins the rest', async () => {
  const free = await addPicture(cms)
  await draftPost({ image })
  const { body } = await ed('PATCH', `/media?where[id][in]=${image},${free}`, { deletedAt: now() })
  expect(body.docs.map((doc: { id: string }) => doc.id)).toEqual([free])
  expect(body.errors).toMatchObject([{ id: image }])
  expect((await boss('GET', `/media/${image}`)).status).toBe(200)
  expect((await boss('GET', `/media/${free}`)).status).toBe(404)
})

it('once removed everywhere, it can be binned, even though earlier versions still have it', async () => {
  const id = await publishedPost({ image })
  await ed('PATCH', `/posts/${id}`, { image: await addPicture(cms), _status: 'published' })
  expect((await bin('media', image)).status).toBe(200)
})

it('a picture used only in a binned post can be binned', async () => {
  const id = await publishedPost({ image })
  expect((await bin('posts', id)).status).toBe(200)
  expect((await bin('media', image)).status).toBe(200)
})

it('a long list of places is shortened', async () => {
  for (let n = 1; n <= 7; n++) await draftPost({ title: `Post ${n}`, image })
  const { body } = await bin('media', image)
  expect(body.errors[0].message).toMatch(/^This is still used in: (Posts: Post \d, ){4}Posts: Post \d and 2 more\. /)
})

it('something in the bin cannot be published again through an earlier version', async () => {
  const id = await publishedPost({ image })
  const other = await addPicture(cms)
  await ed('PATCH', `/posts/${id}`, { image: other, _status: 'published' })
  expect((await bin('media', image)).status).toBe(200)
  const { docs } = (await ed('GET', `/posts/versions?where[parent][equals]=${id}&sort=createdAt`)).body
  expect((await ed('POST', `/posts/versions/${docs[0].id}`)).status).toBe(200)
  const res = await ed('PATCH', `/posts/${id}`, { _status: 'published' })
  expect(res.status).toBe(400)
  expect(res.body.errors[0].message).toContain('Main picture')
  expect((await cms.call('GET', `/posts/${id}?depth=0`)).body.image).toBe(other)
})

it('a post, service or page cannot be published with a picture from the bin', async () => {
  await bin('media', image)
  const service = {
    ...{ title: 'Tax', type: 'main', position: 1, tag: 'TAX', description: 'Text', timeline: '2 days' },
    ...{ authority: 'FTA', keyFeatures: [{ text: 'VAT' }], steps: [{ title: 'One', description: 'Do' }] },
    _status: 'published',
  }
  for (const picture of [{ image }, { image: await addPicture(cms), seo: { shareImage: image } }]) {
    const { status, body } = await ed('POST', '/services', { ...service, ...picture })
    expect(status).toBe(400)
    expect(body.errors[0].message).toMatch(/picture/i)
  }
  // REQ-082: an author's photo too.
  const author = await ed('POST', '/authors', { name: 'Sam', photo: image })
  expect(author.status).toBe(400)
  expect(author.body.errors[0].message).toMatch(/photo/i)
})

it('saving a new item with several links never fails by chance', async () => {
  const picture = await addPicture(cms)
  for (let n = 0; n < 40; n++) {
    const links = { image: picture, seo: { shareImage: picture } }
    await publishedPost({ title: `Post ${n}`, ...links })
  }
})
