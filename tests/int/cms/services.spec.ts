import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { addPicture, addStaff, type Cms, startCms } from './helpers'

/** The 14 web names the CRM accepts today. */
const CRM_WEB_NAMES = [
  ...['business-incorporation', 'visa-services', 'pro-government-liaison', 'office-rentals', 'banking'],
  ...['family-golden-visa', 'digital-marketing', 'trademark-ip-registration', 'tax-readiness'],
  ...['legal-translation-attestation', 'customs-client-code', 'hr-payroll-wps', 'corporate-secretarial'],
  'uae-business-license',
]

let cms: Cms
let boss: Awaited<ReturnType<typeof addStaff>>['boss']
let ed: typeof boss
let image: string
let id: string

const service = (changes: object = {}) => ({
  title: 'Visa Services',
  webName: 'visa-services',
  type: 'main',
  position: 2,
  tag: 'VISA & IMMIGRATION',
  description: 'Visas for companies and families.',
  image,
  keyFeatures: [{ text: 'Golden visas' }],
  timeline: '2 - 4 business days',
  authority: 'GDRFA',
  steps: [{ title: 'Entry permit', description: 'We prepare the papers.' }],
  _status: 'published',
  ...changes,
})

beforeAll(async () => {
  cms = await startCms()
  ;({ boss, ed } = await addStaff(cms))
  image = await addPicture(cms)
})
afterAll(() => cms?.stop())
beforeEach(async () => {
  await cms.payload.delete({ collection: 'services', where: { id: { exists: true } }, trash: true })
  id = (await ed('POST', '/services', service())).body.doc.id
})

const seen = async () => (await cms.call('GET', `/services/${id}`)).body

it('REQ-004: an editor cannot change a web name or type', async () => {
  const res = await ed('PATCH', `/services/${id}`, service({ title: 'Visas', webName: 'visas', type: 'offer' }))
  expect(res.status).toBe(200)
  expect(await seen()).toMatchObject({ title: 'Visas', webName: 'visa-services', type: 'main' })
  await ed('PATCH', `/services/${id}`, service({ webName: '' }))
  expect((await seen()).webName).toBe('visa-services')
})

it('REQ-004: an editor cannot bin, delete or unpublish a service', async () => {
  const bin = { deletedAt: new Date().toISOString() }
  expect((await ed('PATCH', `/services/${id}`, bin)).status).toBe(403)
  expect((await ed('DELETE', `/services/${id}`)).status).toBe(403)
  expect((await ed('PATCH', `/services/${id}`, { _status: 'draft' })).status).toBe(403)
  await ed('PATCH', '/services?where[id][exists]=true', bin)
  await ed('PATCH', '/services?where[id][exists]=true', { _status: 'draft' })
  await ed('DELETE', '/services?where[id][exists]=true')
  expect(await seen()).toMatchObject({ title: 'Visa Services', _status: 'published' })
})

it('REQ-004: an admin can do all of these', async () => {
  await boss('PATCH', `/services/${id}`, service({ webName: 'visas', type: 'additional' }))
  expect(await seen()).toMatchObject({ webName: 'visas', type: 'additional' })
  expect((await boss('PATCH', `/services/${id}`, { _status: 'draft' })).status).toBe(200)
  expect((await cms.call('GET', `/services/${id}`)).status).toBe(404)
  expect((await boss('PATCH', `/services/${id}`, { deletedAt: new Date().toISOString() })).status).toBe(200)
  expect((await boss('DELETE', `/services/${id}?trash=true`)).status).toBe(200)
})

it('REQ-008: anyone on staff can restore an older version, and it keeps the current web name and type', async () => {
  await boss('PATCH', `/services/${id}`, service({ title: 'Visas', webName: 'visas', type: 'additional' }))
  const first = (await ed('GET', `/services/versions?where[parent][equals]=${id}&sort=createdAt`)).body.docs[0]
  expect(first.version).toMatchObject({ title: 'Visa Services', webName: 'visa-services' })
  for (const person of [ed, boss]) {
    const { status, body } = await person('POST', `/services/versions/${first.id}`)
    expect(status).toBe(200)
    expect(body).toMatchObject({ title: 'Visa Services', webName: 'visas', type: 'additional', _status: 'draft' })
    expect((await person('PATCH', `/services/${id}`, { _status: 'published' })).status).toBe(200)
    expect(await seen()).toMatchObject({ title: 'Visa Services', webName: 'visas' })
  }
})

it('REQ-006: an unfinished draft saves, but publishing it is refused', async () => {
  const draft = await ed('POST', '/services?draft=true', { title: 'Golden Visa', _status: 'draft' })
  expect(draft.status).toBe(201)
  expect((await cms.call('GET', `/services/${draft.body.doc.id}`)).status).toBe(404)
  const res = await ed('PATCH', `/services/${draft.body.doc.id}`, { _status: 'published' })
  expect(res.status).toBe(400)
  for (const name of ['Picture', 'Steps', 'Description', 'Position']) {
    expect(res.body.errors[0].message).toContain(name)
  }
})

it('only a main service needs a picture', async () => {
  const without = { webName: 'other', image: null }
  expect((await ed('POST', '/services', service(without))).status).toBe(400)
  expect((await ed('POST', '/services', service({ ...without, type: 'additional' }))).status).toBe(201)
})

it('an offer needs only a title, web name and position', async () => {
  const offer = { title: 'Freezone & Lifetime Visa', type: 'offer', position: 1, _status: 'published' }
  const res = await ed('POST', '/services', offer)
  expect(res.status).toBe(201)
  expect(res.body.doc.webName).toBe('freezone-lifetime-visa')
})

it('REQ-011: accepts all 14 web names the CRM accepts today', async () => {
  expect(CRM_WEB_NAMES).toHaveLength(14)
  for (const webName of CRM_WEB_NAMES) {
    expect((await boss('PATCH', `/services/${id}`, service({ webName }))).status, webName).toBe(200)
    expect((await seen()).webName).toBe(webName)
  }
})

it.each(['Visa Services', 'visa--services', '-visa', 'visa/services', 'فيزا', 'x'.repeat(61)])(
  'refuses the web name "%s"',
  async (webName) => {
    expect((await boss('PATCH', `/services/${id}`, service({ webName }))).status).toBe(400)
  },
)

it('two services cannot share a web name, even if one is a draft', async () => {
  expect((await ed('POST', '/services', service())).status).toBe(400)
  const draft = service({ _status: 'draft' })
  expect((await ed('POST', '/services?draft=true', draft)).status).toBe(400)
  const other = (await ed('POST', '/services', service({ webName: 'other' }))).body.doc.id
  expect((await boss('PATCH', `/services/${other}`, { webName: 'visa-services', _status: 'published' })).status).toBe(400)
})

it('duplicating a service makes a draft with its own web name', async () => {
  const { status, body } = await ed('POST', `/services/${id}/duplicate`, {})
  expect(status).toBe(200)
  expect(body.doc).toMatchObject({ webName: 'visa-services-copy', _status: 'draft' })
  expect((await ed('PATCH', `/services/${body.doc.id}`, { _status: 'published' })).status).toBe(200)
})
