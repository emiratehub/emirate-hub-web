import type { Field } from 'payload'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { addPicture, addStaff, type Cms, startCms } from './helpers'

const PAGES = ['home', 'about', 'services-page', 'blog-page']

type Data = Record<string, unknown>

let cms: Cms
let boss: Awaited<ReturnType<typeof addStaff>>['boss']
let ed: typeof boss
let image: string
let service: string
let offer: string

const fieldsOf = (page: string) => cms.payload.config.globals.find((g) => g.slug === page)!.fields

/** Something valid for every box of a page, so the tests follow the pages as they change. */
const fill = (fields: Field[]): Data =>
  Object.assign(
    {},
    ...fields.map((field): Data => {
      if (field.type === 'collapsible' || field.type === 'row') return fill(field.fields)
      if (field.type === 'group' && 'name' in field) return { [field.name!]: fill(field.fields) }
      if (!('name' in field) || !('required' in field) || !field.required) return {}
      const one = () => {
        if (field.type === 'array') return fill(field.fields)
        if (field.type === 'number') return 3999
        if (field.type === 'select') return (field.options[0] as { value: string }).value
        if (field.type === 'upload') return image
        if (field.type === 'relationship') return field.name === 'service' || field.name === 'offers' ? offer : service
        return `A ${field.name}`
      }
      const many = field.type === 'array' || ('hasMany' in field && field.hasMany)
      return { [field.name!]: many ? [one()] : one() }
    }),
  )

const publish = (page: string, changes: Data = {}) =>
  ed('POST', `/globals/${page}`, { ...fill(fieldsOf(page)), ...changes, _status: 'published' })
const seen = async (page: string) => (await cms.call('GET', `/globals/${page}?depth=2`)).body
const sectionsOf = (page: string) =>
  // REQ-085: each section sits in a collapsible, so look one level in.
  fieldsOf(page)
    .flatMap((f) => (f.type === 'collapsible' ? f.fields : [f]))
    .filter((f) => f.type === 'group' && f.fields.some((s) => 'name' in s && s.name === 'shown'))

/** #168: an offer's own price card details. */
const priceCard = (changes: Data = {}) => ({
  tagline: 'For new firms', icon: 'briefcase', priceLabel: 'Starting at', price: 3999, features: [{ text: 'A licence' }], ...changes,
})

/** #168: an offer's own price card details. */
const priceCard = (changes: Data = {}) => ({
  tagline: 'For new firms', icon: 'briefcase', priceLabel: 'Starting at', price: 3999, features: [{ text: 'A licence' }], ...changes,
})

const serviceData = () => ({
  title: 'Visa Services',
  type: 'main',
  position: 1,
  tag: 'VISA',
  description: 'For families.',
  image,
  keyFeatures: [{ text: 'Golden visas' }],
  timeline: '2 days',
  authority: 'GDRFA',
  steps: [{ title: 'Permit', description: 'Papers.' }],
  _status: 'published',
})

beforeAll(async () => {
  cms = await startCms()
  ;({ boss, ed } = await addStaff(cms))
  image = await addPicture(cms)
})
afterAll(() => cms?.stop())
beforeEach(async () => {
  await cms.payload.db.deleteMany({ collection: 'services', where: {} })
  service = (await boss('POST', '/services', serviceData())).body.doc.id
  const deal = { title: 'Freezone & Lifetime Visa', type: 'offer', position: 1, card: priceCard(), _status: 'published' }
  offer = (await boss('POST', '/services', deal)).body.doc.id
})

it('REQ-002: an editor can edit and publish every page', async () => {
  for (const page of PAGES) {
    const res = await publish(page)
    expect(res.body.errors, page).toBeUndefined()
    expect(res.status).toBe(200)
    expect(await seen(page)).toMatchObject({ hero: { shown: true, highlight: 'A highlight' } })
    expect((await cms.call('POST', `/globals/${page}`, {})).status).toBe(403)
  }
})

it('REQ-006: a stranger never sees a page draft', async () => {
  for (const page of PAGES) {
    await publish(page)
    const draft = { hero: { highlight: 'Secret' }, _status: 'draft' }
    expect((await ed('POST', `/globals/${page}?draft=true`, draft)).status).toBe(200)
    for (const query of ['', '?draft=true']) {
      const { status, body } = await cms.call('GET', `/globals/${page}${query}`)
      expect(status).toBe(200)
      expect(JSON.stringify(body)).not.toContain('Secret')
    }
  }
})

it('REQ-009: every section can be switched off and on, and keeps its text', async () => {
  expect(PAGES.flatMap(sectionsOf)).toHaveLength(15)
  for (const page of PAGES) {
    const full = fill(fieldsOf(page)) as Record<string, Data>
    for (const field of sectionsOf(page)) {
      const name = (field as { name: string }).name
      await publish(page)
      expect((await publish(page, { [name]: { shown: false } })).status, `${page} ${name}`).toBe(200)
      expect((await seen(page))[name]).toMatchObject({ shown: false })
      await publish(page, { [name]: { shown: true } })
      const text = Object.entries(full[name]).filter(([, value]) => typeof value === 'string' && value.startsWith('A '))
      expect((await seen(page))[name]).toMatchObject({ shown: true, ...Object.fromEntries(text) })
    }
  }
})

it('REQ-009: sections are fixed, so nothing on a page can put them in another order', () => {
  for (const page of PAGES) {
    const types = fieldsOf(page).map((field) => field.type)
    expect(types).not.toContain('blocks')
    expect(types).not.toContain('array')
  }
})

it('REQ-011: changing a service changes it on the home page', async () => {
  await publish('home')
  await ed('PATCH', `/services/${service}`, { title: 'Visas', description: 'New text.', _status: 'published' })
  expect((await seen('home')).services.services[0]).toMatchObject({ title: 'Visas', description: 'New text.' })
  // A newer draft stays hidden.
  await ed('PATCH', `/services/${service}?draft=true`, { title: 'Secret', _status: 'draft' })
  expect(JSON.stringify(await seen('home'))).not.toContain('Secret')
})

it('REQ-011: the home page cannot hold its own copy of a service text', async () => {
  const home = fill(fieldsOf('home')) as { services: Data }
  await publish('home', { services: { ...home.services, title: 'Own copy', cards: [{ title: 'Own copy' }] } })
  expect(JSON.stringify(await seen('home'))).not.toContain('Own copy')
})

it('the top banner cannot be published without a service, nor the prices without an offer', async () => {
  const home = fill(fieldsOf('home')) as { hero: Data; pricing: Data }
  for (const [changes, box] of [
    [{ hero: { ...home.hero, service: null } }, 'Service or offer'],
    [{ pricing: { ...home.pricing, offers: [] } }, 'Offers to show'],
  ] as const) {
    const res = await publish('home', changes)
    expect(res.status).toBe(400)
    expect(JSON.stringify(res.body.errors)).toContain(box)
  }
})

it('REQ-011 (#168): the prices section shows only offers that have a price', async () => {
  const home = fill(fieldsOf('home')) as { pricing: Data }
  const noPrice = (await boss('POST', '/services', { title: 'Banner deal', type: 'offer', position: 2, _status: 'published' })).body.doc.id
  for (const picked of [noPrice, service]) {
    expect((await publish('home', { pricing: { ...home.pricing, offers: [picked] } })).status).toBe(400)
  }
  expect((await publish('home', { pricing: { ...home.pricing, offers: [offer] } })).status).toBe(200)
  expect((await seen('home')).pricing.offers[0]).toMatchObject({ title: 'Freezone & Lifetime Visa', card: { price: 3999, features: [{ text: 'A licence' }] } })
})

it('REQ-011 (#168): an offer with a price needs the rest of its price card', async () => {
  const add = (card: Data) => boss('POST', '/services', { title: 'Mainland deal', type: 'offer', position: 3, card, _status: 'published' })
  for (const missing of ['tagline', 'icon', 'priceLabel', 'features']) {
    const res = await add(priceCard({ [missing]: missing === 'features' ? [] : null }))
    expect(res.status, missing).toBe(400)
  }
  expect((await add(priceCard({ badge: 'BEST VALUE', popular: true }))).status).toBe(201)
})

it('a page cannot be published with a service that visitors cannot see', async () => {
  const hidden = (await ed('POST', '/services?draft=true', { title: 'Secret', type: 'offer', _status: 'draft' })).body.doc.id
  const home = fill(fieldsOf('home')) as { hero: Data }
  await publish('home')
  const changes = { hero: { ...home.hero, service: hidden } }
  expect((await publish('home', changes)).status).toBe(400)
  // A draft page may point to it, and visitors still see nothing.
  expect((await ed('POST', '/globals/home?draft=true', { ...changes, _status: 'draft' })).status).toBe(200)
  expect(JSON.stringify(await seen('home'))).not.toContain('Secret')
})

it('an offer cannot be shown as a service card, because it has no page', async () => {
  const home = fill(fieldsOf('home')) as { services: Data }
  expect((await publish('home', { services: { ...home.services, services: [offer] } })).status).toBe(400)
})

it('REQ-009: the text of a switched-off section is not readable by visitors, but staff still see it', async () => {
  for (const page of PAGES) {
    const full = fill(fieldsOf(page)) as Record<string, Data>
    const name = (sectionsOf(page)[0] as { name: string }).name
    expect((await publish(page, { [name]: { ...full[name], shown: false } })).status, page).toBe(200)
    expect((await seen(page))[name], page).toEqual({ shown: false })
    const staff = (await ed('GET', `/globals/${page}?depth=0`)).body[name]
    expect(staff, page).toMatchObject({ shown: false, highlight: 'A highlight' })
  }
})
