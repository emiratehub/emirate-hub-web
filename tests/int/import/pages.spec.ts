import { afterAll, beforeAll, expect, it } from 'vitest'

import { buildItems } from '../../../src/import/build'
import { PAGE_SEO } from '../../../src/import/code-texts'
import type { Copy } from '../../../src/import/copy'
import { mergeQuestions } from '../../../src/import/pages'
import { importItems, ref } from '../../../src/import/run'
import { addPicture, type Cms, startCms } from '../cms/helpers'

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

it('a settings page can link pictures, though nobody is signed in', async () => {
  const logo = await addPicture(cms)
  const item = { source: 'logo-test', global: 'header-footer' as const, data: { logo, footerLogo: logo } }
  const report = await importItems(cms.payload, [item], { write: true })
  expect(report.failed?.error ?? '').not.toMatch(/Logo/)
  const { docs } = await cms.payload.find({ collection: 'action-log', where: { area: { equals: 'Header and footer' } } })
  expect(docs.map((entry) => entry.person)).toEqual(report.failed ? [] : ['Content import'])
})

const copyOf = (docs: object[]) => ({ folder: '', docs, manifest: { pictures: [], stockPhotos: [] } }) as never as Copy
const service = (id: string, webName: string) => ({ _id: id, _type: 'emirateCorporateService', slug: { current: webName } })
const SETTINGS = [
  service('s1', 'visa-services'),
  service('s2', 'banking'),
  { _id: 'x', _type: 'emirateAdditionalServicesSection', services: [{ _key: 'a', id: 'tax-readiness' }] },
  {
    _id: 'f', _type: 'emirateFooter', email: ' info@emiratehub.ae ', phone: '+971 50 943 2297',
    coreServices: [
      { name: 'Visa', href: 'services/visa-services' },
      { name: 'Bank', href: '/services/corporate-bank-account-opening' },
      { name: 'Tax', href: '/services/corporate-tax-vat-compliance' },
    ],
  },
  { _id: 'n', _type: 'emirateNavbar', whatsappUrl: 'https://wa.me/971509432297', navLinks: [{ name: 'Home', href: '/' }] },
  {
    _id: 'g', _type: 'emirateGlobalSeo', siteName: 'Emirate Hub', supportEmail: 'contact@emiratehub.ae',
    addressLocality: 'Business Bay, Dubai', addressCountry: 'United Arab Emirates',
    gtmEnabled: true, gtmContainerId: 'GTM-KR8LLVTJ', gaEnabled: false, gaMeasurementId: 'G-F8TZMCWK75',
    socialLinks: [{ platform: 'X (Twitter)', url: 'https://x.com/emiratehub' }],
  },
  {
    _id: 'l', _type: 'emirateAboutLocation',
    mapEmbedUrl: 'https://maps.google.com/maps?q=Iris+Bay+Tower,+Business+Bay,+Dubai&t=&z={zoom}&output=embed',
    cards: {
      headOffice: { unit: '2204', building: 'Iris Bay Tower' },
      workingHours: {
        schedule: [
          { days: 'Mon – Fri', hours: '9:00 AM – 6:00 PM', isClosed: false },
          { days: 'Sunday', hours: 'Closed', isClosed: true },
        ],
      },
    },
  },
  {
    _id: 'q', _type: 'emirateHomeFaq',
    faqs: [
      { question: 'How much?', answer: 'From AED 12,500.' },
      { question: 'Own 100%?', answer: 'Yes.' },
      { question: 'How much? ', answer: 'No hidden fees.' },
    ],
  },
  { _id: 'b', _type: 'emirateHomeBlogSection', active: true, title: 'Blogs' },
]
const built = (source: string) => buildItems(copyOf(SETTINGS)).find((item) => item.source === source)?.data

it('company details take the email visitors see (ADR-0025 R1), and the formats Payload checks', () => {
  expect(built('settings:company-details')).toMatchObject({
    email: 'info@emiratehub.ae',
    phone: '+971 50 943 2297',
    whatsapp: '+971 50 943 2297',
    address: { unit: '2204', building: 'Iris Bay Tower', area: 'Business Bay, Dubai', country: 'United Arab Emirates' },
    mapPlace: 'Iris Bay Tower, Business Bay, Dubai',
    hours: [
      { days: 'Mon – Fri', closed: false, opens: '9:00 AM', closes: '6:00 PM' },
      { days: 'Sunday', closed: true },
    ],
    social: [{ platform: 'twitter', link: 'https://x.com/emiratehub' }],
  })
})

it("the footer's service links follow the site's own redirects", () => {
  expect(built('settings:header-footer')).toMatchObject({
    footerServices: [
      ref('emirateCorporateService:s1'),
      ref('emirateCorporateService:s2'),
      ref('emirateAdditionalServicesSection:tax-readiness'),
    ],
  })
})

it('ADR-0025 R2: a question asked twice becomes one, with both answers', () => {
  expect(mergeQuestions([
    { question: 'How much?', answer: 'From AED 12,500.' },
    { question: 'Own 100%?', answer: 'Yes.' },
    { question: 'how much? ', answer: 'No hidden fees.' },
    { question: 'Own 100%?', answer: 'Yes.' },
  ])).toEqual([
    { question: 'How much?', answer: 'From AED 12,500.\n\nNo hidden fees.' },
    { question: 'Own 100%?', answer: 'Yes.' },
  ])
})

it('ADR-0025 R6: the home Blog section is off with no posts picked, and pages get the search details they show today', () => {
  expect(built('page:home')).toMatchObject({ blog: { shown: false, posts: [] }, seo: PAGE_SEO.home })
})

it('ADR-0025 R4: brand colours start at their defaults, and tracking keeps its IDs and switches', () => {
  expect(built('settings:brand')).toEqual({})
  expect(built('settings:search-tracking')).toMatchObject({
    tagManager: { on: true, code: 'GTM-KR8LLVTJ' },
    analytics: { on: false, code: 'G-F8TZMCWK75' },
    pixel: { on: false },
  })
})

it('a page with nothing in the copy is skipped', () => {
  expect(buildItems(copyOf([])).map((item) => item.source)).toEqual([])
})
