import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { crmServicesUrl, sendServicesToCrm, servicesSent } from '../../../src/cms/crm-services'
import { addPicture, type Cms, startCms } from './helpers'

let cms: Cms
let image: string
let sent: { url: string; key: string | null; body: { services: { slug: string; title: string; type: string }[] } }[]
let answer = 200

const service = (changes: object = {}) => ({
  title: 'Visa Services',
  webName: 'visa-services',
  type: 'main',
  position: 1,
  tag: 'VISA',
  description: 'Visas for companies and families.',
  image,
  keyFeatures: [{ text: 'Golden visas' }],
  steps: [{ title: 'Entry permit', description: 'We prepare the papers.' }],
  _status: 'published',
  ...changes,
})
const offer = (changes: object = {}) => ({ title: 'Dubai Mainland License', webName: 'dubai-mainland-license', type: 'offer', position: 1, _status: 'published', ...changes })

beforeAll(async () => {
  cms = await startCms()
  image = await addPicture(cms)
})
afterAll(() => cms?.stop())
beforeEach(async () => {
  vi.stubEnv('BACKEND_API_URL', 'http://crm.test/api')
  vi.stubEnv('CRM_LEAD_KEY', 'test-key')
  answer = 200
  sent = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    sent.push({ url, key: new Headers(init.headers).get('x-website-key'), body: JSON.parse(String(init.body)) })
    return new Response('{}', { status: answer })
  })
  await cms.payload.db.deleteMany({ collection: 'services', where: {} })
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const last = () => sent.at(-1)?.body.services.map((s) => `${s.type}:${s.slug}:${s.title}`)

it('REQ-098: publishing a service sends the whole published list to the CRM with the website key', async () => {
  await cms.payload.create({ collection: 'services', data: service() as never })
  await servicesSent()
  expect(sent.at(-1)?.url).toBe('http://crm.test/api/v1/website/services')
  expect(sent.at(-1)?.key).toBe('test-key')
  expect(last()).toEqual(['main:visa-services:Visa Services'])
})

it('REQ-098: main services come first, then offers, each by position; drafts are not sent', async () => {
  await cms.payload.create({ collection: 'services', data: offer() as never })
  await cms.payload.create({ collection: 'services', data: service({ title: 'Banking', webName: 'banking', position: 2 }) as never })
  await cms.payload.create({ collection: 'services', data: service() as never })
  await cms.payload.create({ collection: 'services', data: service({ title: 'Draft', webName: 'draft-one', position: 3, _status: 'draft' }) as never, draft: true })
  await servicesSent()
  expect(last()).toEqual(['main:visa-services:Visa Services', 'main:banking:Banking', 'offer:dubai-mainland-license:Dubai Mainland License'])
})

it('REQ-098: a rename and an unpublish are sent', async () => {
  const visa = await cms.payload.create({ collection: 'services', data: service() as never })
  await cms.payload.create({ collection: 'services', data: offer() as never })
  await cms.payload.update({ collection: 'services', id: visa.id, data: { title: 'Visa & Residency' } })
  await servicesSent()
  expect(last()).toContain('main:visa-services:Visa & Residency')
  await cms.payload.update({ collection: 'services', id: visa.id, data: { _status: 'draft' } })
  await servicesSent()
  expect(last()).toEqual(['offer:dubai-mainland-license:Dubai Mainland License'])
})

it('REQ-098: deleting a service sends the list without it', async () => {
  const visa = await cms.payload.create({ collection: 'services', data: service() as never })
  await cms.payload.create({ collection: 'services', data: offer() as never })
  await cms.payload.delete({ collection: 'services', id: visa.id })
  await servicesSent()
  expect(last()).toEqual(['offer:dubai-mainland-license:Dubai Mainland License'])
})

it('REQ-098: a failed send never stops the save, and reports false', async () => {
  answer = 500
  const visa = await cms.payload.create({ collection: 'services', data: service() as never })
  expect(visa.id).toBeTruthy()
  expect(await sendServicesToCrm(cms.payload)).toBe(false)
  vi.stubGlobal('fetch', async () => {
    throw new Error('down')
  })
  expect(await sendServicesToCrm(cms.payload)).toBe(false)
})

it('REQ-098: nothing is sent without the CRM address or key, or with nothing published', async () => {
  vi.stubEnv('CRM_LEAD_KEY', '')
  await cms.payload.create({ collection: 'services', data: service() as never })
  await servicesSent()
  expect(sent).toHaveLength(0)
  vi.stubEnv('CRM_LEAD_KEY', 'test-key')
  await cms.payload.db.deleteMany({ collection: 'services', where: {} })
  expect(await sendServicesToCrm(cms.payload)).toBe(false)
  expect(sent).toHaveLength(0)
})

it('REQ-098: the CRM address works with or without /api at the end', () => {
  vi.stubEnv('BACKEND_API_URL', 'https://api.example.com/')
  expect(crmServicesUrl()).toBe('https://api.example.com/api/v1/website/services')
  vi.stubEnv('BACKEND_API_URL', '')
  expect(crmServicesUrl()).toBeNull()
})
