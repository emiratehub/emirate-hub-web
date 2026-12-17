import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { addAuthor, addPicture, addStaff, type Cms, paragraph, startCms, writing } from './helpers'

let cms: Cms
let boss: Awaited<ReturnType<typeof addStaff>>['boss']
let ed: typeof boss
let image: string
let category: string
let author: string

const bin = { deletedAt: new Date().toISOString() }
const post = (changes: object = {}) => ({
  title: 'How to start',
  excerpt: 'The first steps.',
  image,
  category,
  author,
  content: writing('Start here.'),
  _status: 'published',
  ...changes,
})
const testimonial = { name: 'Alex', quote: 'Quick and clear.', _status: 'published' }
const legalPage = { title: 'Privacy Policy', content: writing('We keep little.'), _status: 'published' }
const link = (fields: object) =>
  paragraph({
    type: 'link',
    version: 3,
    direction: 'ltr',
    format: '',
    indent: 0,
    id: '6b1fdcf29aab0a7d7a8b483e',
    fields: { linkType: 'custom', newTab: false, ...fields },
    children: [{ type: 'text', version: 1, text: 'here', format: 0, mode: 'normal', style: '', detail: 0 }],
  })

beforeAll(async () => {
  cms = await startCms()
  author = await addAuthor(cms)
  ;({ boss, ed } = await addStaff(cms))
  image = await addPicture(cms)
})
afterAll(() => cms?.stop())
beforeEach(async () => {
  for (const collection of ['posts', 'categories', 'testimonials', 'legal-pages'] as const) {
    await cms.payload.delete({ collection, where: { id: { exists: true } }, trash: true })
  }
  category = (await ed('POST', '/categories', { title: 'Tax & VAT', position: 1 })).body.doc.id
})

it('REQ-002: an editor can write, publish and bin a post, category and testimonial', async () => {
  for (const [list, data, change] of [
    ['posts', post(), { title: 'Changed' }],
    ['testimonials', testimonial, { name: 'Changed' }],
    ['categories', { title: 'Growth', position: 2 }, { title: 'Changed' }],
  ] as const) {
    const made = await ed('POST', `/${list}`, data)
    expect(made.status, list).toBe(201)
    const path = `/${list}/${made.body.doc.id}`
    expect((await ed('PATCH', path, { ...change, _status: 'published' })).status).toBe(200)
    expect((await cms.call('GET', path)).body).toMatchObject(change)
    expect((await ed('PATCH', path, bin)).status).toBe(200)
    expect((await ed('DELETE', `${path}?trash=true`)).status).toBe(403)
    expect((await boss('DELETE', `${path}?trash=true`)).status).toBe(200)
  }
})

it('REQ-002: an editor can edit and publish a legal page, but not add or remove one', async () => {
  expect((await ed('POST', '/legal-pages', legalPage)).status).toBe(403)
  const { doc } = (await boss('POST', '/legal-pages', legalPage)).body
  expect(doc.webName).toBe('privacy-policy')
  const path = `/legal-pages/${doc.id}`
  expect((await ed('PATCH', path, { title: 'Privacy', webName: 'x', _status: 'published' })).status).toBe(200)
  expect((await cms.call('GET', path)).body).toMatchObject({ title: 'Privacy', webName: 'privacy-policy' })
  for (const data of [bin, { _status: 'draft' }]) expect((await ed('PATCH', path, data)).status).toBe(403)
  expect((await ed('DELETE', path)).status).toBe(403)
})

it('REQ-006: a stranger sees only published posts, testimonials and legal pages', async () => {
  for (const [list, data] of [
    ['posts', post()],
    ['testimonials', testimonial],
    ['legal-pages', legalPage],
  ] as const) {
    await boss('POST', `/${list}?draft=true`, { ...data, title: 'Hidden', name: 'Hidden', _status: 'draft' })
    await boss('POST', `/${list}`, data)
    const { docs } = (await cms.call('GET', `/${list}?draft=true`)).body
    expect(docs, list).toHaveLength(1)
    expect(JSON.stringify(docs)).not.toContain('Hidden')
    expect((await cms.call('POST', `/${list}`, data)).status).toBe(403)
  }
})

it('REQ-006: a stranger cannot see what is in the bin', async () => {
  for (const [list, data] of [
    ['posts', post()],
    ['testimonials', testimonial],
    ['legal-pages', legalPage],
    ['categories', { title: 'Old', position: 3 }],
    ['services', { title: 'Old', type: 'offer', position: 1, _status: 'published' }],
  ] as const) {
    const { id } = (await boss('POST', `/${list}`, data)).body.doc
    await boss('PATCH', `/${list}/${id}`, bin)
    for (const query of ['', '?trash=true', '?trash=true&draft=true']) {
      expect((await cms.call('GET', `/${list}/${id}${query}`)).status, list + query).toBe(404)
      expect(JSON.stringify((await cms.call('GET', `/${list}${query}`)).body)).not.toContain(id)
    }
    expect((await ed('GET', `/${list}/${id}?trash=true`)).status).toBe(200)
  }
})

it('REQ-011: renaming a category shows on its posts', async () => {
  const { id } = (await ed('POST', '/posts', post())).body.doc
  await ed('PATCH', `/categories/${category}`, { title: 'Taxes' })
  expect((await cms.call('GET', `/posts/${id}`)).body.category).toMatchObject({ title: 'Taxes', webName: 'tax-vat' })
})

it.each(['javascript:alert(1)', ' javascript:alert(1)', 'JAVASCRIPT:x', 'data:text/html,x', '//evil.example', '/\\evil.example', 'http://x.example', 'visa', ''])(
  'refuses a link to "%s"',
  async (url) => {
    const res = await ed('POST', '/posts', post({ content: writing('Read', link({ url })) }))
    expect(res.status).toBe(400)
  },
)

it.each(['https://u.ae/en', '/services', '/#contact-us', '#steps', 'mailto:info@example.com', 'tel:+97140000000'])(
  'keeps a link to "%s" as it is',
  async (url) => {
    const res = await ed('POST', '/posts', post({ content: writing('Read', link({ url })) }))
    expect(res.status).toBe(201)
    expect(res.body.doc.content.root.children[1].children[0].fields.url).toBe(url)
  },
)

it('a post can link to a service and show a picture', async () => {
  const service = { title: 'License', type: 'offer', position: 1, _status: 'published' }
  const { id } = (await ed('POST', '/services', service)).body.doc
  const content = writing('Read', link({ linkType: 'internal', doc: { relationTo: 'services', value: id } }), {
    type: 'upload',
    version: 3,
    format: '',
    id: '6b1fdcf29aab0a7d7a8b4840',
    relationTo: 'media',
    value: image,
    fields: null,
  })
  expect((await ed('POST', '/posts', post({ content }))).status).toBe(201)
})

it('the first publish date stays when a post is published again', async () => {
  const draft = (await ed('POST', '/posts?draft=true', post({ _status: 'draft' }))).body.doc
  expect(draft.publishedOn).toBeFalsy()
  const path = `/posts/${draft.id}`
  const publish = async (title: string) => (await ed('PATCH', path, { title, _status: 'published' })).body.doc.publishedOn
  const first = await publish('One')
  expect(Date.now() - new Date(first).getTime()).toBeLessThan(60_000)
  expect(await publish('Two')).toBe(first)
  const [version] = (await ed('GET', `/posts/versions?where[parent][equals]=${draft.id}&sort=createdAt`)).body.docs
  await ed('POST', `/posts/versions/${version.id}`)
  expect(await publish('Three')).toBe(first)
})

it('a post cannot be published without its main parts', async () => {
  const res = await ed('POST', '/posts', { title: 'Only a title', _status: 'published' })
  expect(res.status).toBe(400)
  for (const name of ['Short summary', 'Main picture', 'Post', 'Category', 'Author']) {
    expect(res.body.errors[0].message).toContain(name)
  }
})

it.each([{ fromLeft: 101 }, { fromTop: -1 }])('refuses a testimonial placed at %o', async (place) => {
  expect((await ed('POST', '/testimonials', { ...testimonial, place })).status).toBe(400)
})
