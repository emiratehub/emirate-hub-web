import { afterAll, beforeAll, expect, it } from 'vitest'

import { addPicture, addStaff, type Cms, startCms } from './helpers'

let cms: Cms
let boss: Awaited<ReturnType<typeof addStaff>>['boss']
let ed: typeof boss
let valid: Record<string, Record<string, unknown>>

beforeAll(async () => {
  cms = await startCms()
  ;({ boss, ed } = await addStaff(cms))
  const logo = await addPicture(cms, 'Logo')
  const service = {
    ...{ title: 'Tax', type: 'additional', position: 1, tag: 'TAX', description: 'Text', timeline: '2 days' },
    ...{ authority: 'FTA', keyFeatures: [{ text: 'VAT' }], steps: [{ title: 'One', description: 'Do' }] },
    _status: 'published',
  }
  const { id } = (await boss('POST', '/services', service)).body.doc
  valid = {
    'company-details': {
      ...{ name: 'Example', legalName: 'Example LLC', about: 'We help.', email: 'info@example.com' },
      ...{ phone: '+971 50 000 0000', whatsapp: '+971500000000', mapLink: 'https://maps.example.com/x' },
      address: { unit: '1', building: 'Tower', area: 'Dubai', country: 'UAE' },
      mapPlace: 'Tower, Dubai',
      hours: [{ days: 'Mon – Fri', opens: '9:00 AM', closes: '6:00 PM' }, { days: 'Sunday', closed: true }],
      social: [{ platform: 'linkedin', link: 'https://linkedin.example/x' }],
    },
    'header-footer': {
      ...{ logo, footerLogo: logo, buttonText: 'Ask', footerText: 'Text', copyright: '© Example' },
      menu: [{ label: 'About', page: '/about' }, { label: 'Contact', page: '/#contact-us' }],
      quickLinks: [{ label: 'Home', page: '/' }],
      footerServices: [id],
    },
    brand: { primary: '#e02126' },
    'search-tracking': {
      ...{ siteName: 'Example', defaultTitle: 'Example', defaultDescription: 'Text' },
      tagManager: { on: true, code: ' GTM-ABC1234 ' },
      analytics: { on: true, code: 'G-ABC1234567' },
      pixel: { on: false, code: '' },
    },
  }
})
afterAll(() => cms?.stop())

const save = (page: string, changes: object = {}) =>
  boss('POST', `/globals/${page}`, { ...valid[page], ...changes })

it('REQ-003: only admins can change the company, header and footer, brand, and search and tracking settings', async () => {
  for (const page of Object.keys(valid)) {
    const saved = await save(page)
    expect(saved.body.errors, page).toBeUndefined()
    expect(saved.status).toBe(200)
    const version = (await boss('GET', `/globals/${page}/versions`)).body.docs[0].id
    for (const call of [ed, cms.call]) {
      expect((await call('POST', `/globals/${page}`, valid[page])).status, page).toBe(403)
      expect((await call('GET', `/globals/${page}/versions`)).status).toBe(403)
      expect((await call('POST', `/globals/${page}/versions/${version}`)).status).toBe(403)
    }
  }
})

it('REQ-003: an editor or stranger cannot read search and tracking', async () => {
  for (const call of [ed, cms.call]) {
    expect((await call('GET', '/globals/search-tracking')).status).toBe(403)
    expect((await call('GET', '/globals/brand')).status).toBe(200)
  }
})

it('tidies what is typed', async () => {
  expect((await save('brand')).body.result.primary).toBe('#E02126')
  expect((await save('search-tracking')).body.result.tagManager.code).toBe('GTM-ABC1234')
})

it.each(['red', '#12', '#GGGGGG', '#E0212680', 'url(x)', ''])('refuses the brand colour "%s"', async (primary) => {
  expect((await save('brand', { primary })).status).toBe(400)
})

it.each([
  ['tagManager', "GTM-1');alert(1)//"],
  ['tagManager', 'UA-1'],
  ['tagManager', ''],
  ['tagManager', 'GTM-ABC1234\nx'],
  ['analytics', "G-ABC1234567'"],
  ['pixel', '<script>'],
])('refuses the %s ID "%s" while it is on', async (tool, id) => {
  expect((await save('search-tracking', { [tool]: { on: true, code: id } })).status).toBe(400)
})

it('refuses a wrong tracking ID even while it is off', async () => {
  expect((await save('search-tracking', { pixel: { on: false, code: '<script>' } })).status).toBe(400)
})

it.each(['https://evil.example', '//evil.example', 'javascript:alert(1)', 'about', ''])(
  'refuses a menu link to "%s"',
  async (page) => {
    expect((await save('header-footer', { menu: [{ label: 'X', page }] })).status).toBe(400)
  },
)

it.each([
  { phone: '050 123' },
  { whatsapp: 'https://wa.me/x' },
  { email: 'nobody' },
  { mapLink: 'javascript:alert(1)' },
  { social: [{ platform: 'linkedin', link: 'http://linkedin.example' }] },
  { hours: [{ days: 'Mon' }] },
])('refuses company details with %o', async (changes) => {
  expect((await save('company-details', changes)).status).toBe(400)
})

it('REQ-008: an admin can restore an earlier palette, and it is recorded', async () => {
  await save('brand', { heading: '#101010' })
  await save('brand', { heading: '#202020' })
  const { docs } = (await boss('GET', '/globals/brand/versions?sort=-createdAt&limit=2')).body
  await cms.payload.db.deleteMany({ collection: 'action-log', where: {} })
  expect((await boss('POST', `/globals/brand/versions/${docs[1].id}`)).status).toBe(200)
  expect((await cms.call('GET', '/globals/brand')).body.heading).toBe('#101010')
  const log = (await boss('GET', '/action-log')).body.docs
  expect(log).toMatchObject([{ action: 'version restored', area: 'Brand', fields: ['Headings'] }])
})
