import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import sharp from 'sharp'
import { afterAll, beforeAll, expect, it } from 'vitest'

import { ALT_TEXT } from '../../../src/import/alt-text'
import { lists } from '../../../src/import/lists'
import { pictures } from '../../../src/import/pictures'
import type { Copy } from '../../../src/import/copy'
import { importItems, type Item } from '../../../src/import/run'

/** Only the lists: this copy has bits of the home page, not enough to publish it. */
const buildItems = (copy: Copy) => [...pictures(copy), ...lists(copy)]
import type { SanityDoc } from '../../../src/import/snapshot'
import { STOCK_PHOTOS } from '../../../src/import/stock-photos'
import { type Cms, startCms } from '../cms/helpers'

const [P1, P2] = Object.keys(ALT_TEXT).filter((id) => id.startsWith('image-'))
const image = (id: string) => ({ _type: 'image', asset: { _type: 'reference', _ref: id } })
const TRICKY = 'Tax & VAT "fast"\nسريع'

const DOCS: SanityDoc[] = [
  {
    _id: 'svc-2', _type: 'emirateCorporateService', title: 'Visa', slug: { current: 'visa-services' }, number: '02',
    serviceType: 'normal service', tag: 'VISA', description: TRICKY, image: image(P2), keyFeatures: ['Fast'],
    timeline: '2 days', jurisdiction: 'GDRFA', steps: [{ _key: 's', step: '01', title: 'Apply', description: 'We apply' }],
    active: true,
  },
  {
    _id: 'svc-1', _type: 'emirateCorporateService', title: 'Setup', slug: { current: 'business-incorporation' },
    number: '01', serviceType: 'main service', tag: 'SETUP', description: 'D', image: image(P1), keyFeatures: ['A'],
    timeline: '3 days', jurisdiction: 'DED', steps: [{ _key: 's', step: '01', title: 'Plan', description: 'We plan' }],
    active: true,
  },
  {
    _id: 'add', _type: 'emirateAdditionalServicesSection',
    services: [
      { _key: 'a', id: 'tax-readiness', title: 'Tax', badge: 'TAX', description: 'D', number: '02', features: ['X'] },
      { _key: 'b', id: 'hr-payroll-wps', title: 'HR', badge: 'HR', description: 'D', number: '01', features: ['Y'], active: false },
    ],
  },
  { _id: 'hero', _type: 'emirateHomeHero', serviceSlug: 'uae-business-license ' },
  {
    _id: 'pricing', _type: 'emirateHomePricing',
    cards: [{ _key: 'c1', title: 'Freezone & Lifetime Visa', tagline: 'Live here', badge: 'BEST VALUE', icon: ' globe ', startingAt: 'Starting at', price: '12,999', features: ['A licence', 'Two visas'], isPopular: true }],
  },
  {
    _id: 'blog', _type: 'emirateBlogSettings',
    categories: [{ _key: 'k0', id: 'all', label: 'All Articles' }, { _key: 'k1', id: 'tax-compliance', label: TRICKY }],
  },
  {
    _id: 'testi', _type: 'emirateHomeTestimonials',
    testimonials: [{ _key: 't', name: 'Irfan', quote: TRICKY, rating: 4, leftPercent: 50, topPercent: 53, image: image(P1) }],
  },
  {
    _id: 'posts', _type: 'emirateHomeBlogSection',
    blogs: [{ _key: 'b', id: 'vat-2026 ', title: 'VAT', excerpt: 'Soon', image: image(P2), active: true }],
  },
  {
    _id: 'ls', _type: 'leadStatus', title: 'Not answering', slug: { current: 'not-answering' }, order: 0,
    outcome: 'none', isDefault: true, isActive: true,
    ...{ color: '#F83A3A', bgColor: '#0284C726', borderColor: '#38BDF84D', textColor: '#FFFFFF' },
  },
]

let cms: Cms
let copy: Copy
let items: Item[]
const picture = async (file: string, colour: string) => {
  const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: colour } }).png().toBuffer()
  await writeFile(path.join(copy.folder, file), png)
  // REQ-084 (#77-6): the real checksum, which the import checks.
  return { file, sha256: createHash('sha256').update(png).digest('hex'), bytes: png.length }
}

beforeAll(async () => {
  cms = await startCms()
  const folder = await mkdtemp(path.join(tmpdir(), 'copy-'))
  await mkdir(path.join(folder, 'pictures'))
  await mkdir(path.join(folder, 'stock-photos'))
  copy = { folder, docs: DOCS, manifest: { pictures: [], stockPhotos: [] } as never }
  copy.manifest.pictures = [
    { id: P1, originalFilename: 'setup.png', ...(await picture(`pictures/${P1}.png`, '#e02126')) },
    { id: P2, originalFilename: 'visa.png', ...(await picture(`pictures/${P2}.png`, '#123456')) },
  ]
  copy.manifest.stockPhotos = await Promise.all(
    STOCK_PHOTOS.map(async ({ id }) => ({ id, ...(await picture(`stock-photos/${id}.png`, '#abcdef')) })),
  )
  items = buildItems(copy)
  const report = await importItems(cms.payload, items, { write: true })
  expect(report.failed).toBeUndefined()
  expect(report.clashes).toEqual([])
})
afterAll(async () => {
  await cms?.stop()
  await rm(copy.folder, { recursive: true, force: true })
})

const find = async (collection: 'services' | 'posts' | 'categories' | 'testimonials' | 'lead-statuses' | 'media') =>
  (await cms.payload.find({ collection, limit: 0, sort: 'position', draft: true, depth: 0 })).docs as unknown as Record<
    string,
    unknown
  >[]

it('REQ-024: each used picture and both stock photos are in the image library, described', async () => {
  const media = await find('media')
  expect(media.map((m) => m.alt).sort()).toEqual([ALT_TEXT[P1], ALT_TEXT[P2], ...STOCK_PHOTOS.map((s) => ALT_TEXT[s.id])].sort())
  expect(media.map((m) => m.filename)).toEqual(expect.arrayContaining([expect.stringMatching(/^setup-[0-9a-f]{8}\.png$/), expect.stringMatching(/^visa-[0-9a-f]{8}\.png$/)]))
})

it('REQ-024: a picture with no description stops the import, by name', () => {
  const unknown = { ...copy, manifest: { ...copy.manifest, pictures: [{ ...copy.manifest.pictures[0], id: 'image-new' }] } }
  expect(() => buildItems(unknown)).toThrow(/image-new has no description/)
})

it('REQ-024: a changed picture file is reported, not replaced', async () => {
  const changed = { ...copy, manifest: { ...copy.manifest, pictures: [{ ...copy.manifest.pictures[0] }] } }
  Object.assign(changed.manifest.pictures[0], await picture(`pictures/${P1}.png`, '#00ff00'))
  const report = await importItems(cms.payload, buildItems(changed).filter((item) => item.source === `picture:${P1}`), { write: true })
  expect(report.clashes.map((clash) => clash.source)).toEqual([`picture:${P1}`])
  expect((await find('media')).length).toBe(4)
})

it('services keep the web names the CRM knows, and all are main services (ADR-0025 R8)', async () => {
  const services = await find('services')
  const main = services.filter((s) => s.type === 'main')
  expect(main.map((s) => [s.webName, s.position])).toEqual([['business-incorporation', 1], ['visa-services', 2]])
  expect(main[1]).toMatchObject({ description: TRICKY, keyFeatures: [{ text: 'Fast' }] })
  expect(typeof main[1].image).toBe('string')
})

const rows = (service: Record<string, unknown>) =>
  ((service.overview ?? []) as { label: string; value: string }[]).map((row) => [row.label, row.value])

it('REQ-078: each service gets today\'s overview rows from its timeline and authority, and the import doesn\'t carry "100% Guaranteed"', async () => {
  const services = await find('services')
  const main = services.find((s) => s.webName === 'visa-services')!
  expect(rows(main)).toEqual([['Estimated Turnaround', expect.any(String)], ['Jurisdiction', 'GDRFA'], ['Advisory', 'Dedicated Manager']])
  expect(JSON.stringify(services.map((s) => s.overview))).not.toContain('Guaranteed')
})

it('additional services get the page details their pages show today', async () => {
  const extra = (await find('services')).filter((s) => s.type === 'additional')
  expect(extra.map((s) => [s.webName, s.position, s._status])).toEqual([
    ['hr-payroll-wps', 1, 'draft'],
    ['tax-readiness', 2, 'published'],
  ])
  expect(rows(extra[1])).toEqual([['Estimated Turnaround', '3 - 7 Business Days'], ['Jurisdiction', 'Federal Tax Authority (FTA)'], ['Advisory', 'Dedicated Manager']])
  expect(rows(extra[0])).toEqual([['Estimated Turnaround', '3 - 5 Business Days'], ['Jurisdiction', 'Dubai & Federal UAE Authorities'], ['Advisory', 'Dedicated Manager']])
  expect(extra[0].image).toBeTruthy()
})

it('the top banner and each price card get an offer of their own (ADR-0025 R3)', async () => {
  const offers = (await find('services')).filter((s) => s.type === 'offer')
  expect(offers.map((s) => [s.webName, s.title, s._status])).toEqual([
    ['uae-business-license', 'UAE Business License', 'published'],
    ['freezone-lifetime-visa', 'Freezone & Lifetime Visa', 'published'],
  ])
})

it('REQ-020 (#168): a price card\'s details go onto its own offer; the top banner\'s offer has none', async () => {
  const offers = (await find('services')).filter((s) => s.type === 'offer')
  expect(offers[1].card).toMatchObject({
    tagline: 'Live here', badge: 'BEST VALUE', icon: 'globe', priceLabel: 'Starting at', price: 12999,
    features: [{ text: 'A licence' }, { text: 'Two visas' }], popular: true,
  })
  expect((offers[0].card as { price?: number } | undefined)?.price ?? null).toBeNull()
})

it('the 4 real categories come over, and "All Articles" does not', async () => {
  expect((await find('categories')).map((c) => [c.webName, c.title])).toEqual([['tax-compliance', TRICKY]])
})

it('testimonials and lead statuses keep their details', async () => {
  expect(await find('testimonials')).toMatchObject([
    { name: 'Irfan', quote: TRICKY, rating: '4', place: { fromLeft: 50, fromTop: 53 }, _status: 'published' },
  ])
  expect(await find('lead-statuses')).toMatchObject([{ webName: 'not-answering', isDefault: true, position: 1 }])
})

it("the home page's blog cards become draft posts that visitors can't see (ADR-0025 R6)", async () => {
  expect((await find('posts')).map((p) => [p.webName, p._status])).toEqual([['vat-2026', 'draft']])
  expect((await cms.call('GET', '/posts')).body.docs).toEqual([])
})
