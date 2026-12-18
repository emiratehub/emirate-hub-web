import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { addStaff, type Cms, startCms } from './helpers'

type Entry = { action: string; itemId?: string; area: string; fields?: string[] }

let cms: Cms
let boss: Awaited<ReturnType<typeof addStaff>>['boss']
let id: string

beforeAll(async () => {
  cms = await startCms()
  ;({ boss } = await addStaff(cms))
  id = (await boss('POST', '/services?draft=true', { title: 'Visas', type: 'main', position: 1, _status: 'draft' })).body.doc.id
})
afterAll(() => cms?.stop())
const clear = () => cms.payload.db.deleteMany({ collection: 'action-log', where: {} })
beforeEach(clear)
const entries = async () =>
  (await cms.payload.find({ collection: 'action-log', sort: 'createdAt', pagination: false })).docs as unknown as Entry[]

const SETTINGS = ['header-footer', 'company-details', 'brand']

it('REQ-007 (#182, Q68): lists and pages with drafts save themselves while someone types, and keep the Save draft button', () => {
  for (const slug of ['services', 'posts', 'legal-pages'] as const) {
    expect(cms.payload.collections[slug].config.versions?.drafts, slug).toMatchObject({ autosave: { interval: 800, showSaveDraftButton: true } })
  }
  for (const slug of ['home', 'about', 'services-page', 'blog-page']) {
    expect(cms.payload.config.globals.find((g) => g.slug === slug)?.versions, slug).toMatchObject({
      drafts: { autosave: { interval: 800, showSaveDraftButton: true } },
    })
  }
})

it('REQ-007 (#182, Q69): settings pages, where saving goes live, have no preview and say so', () => {
  const { livePreview } = cms.payload.config.admin
  for (const slug of SETTINGS) {
    const global = cms.payload.config.globals.find((g) => g.slug === slug)!
    expect(livePreview?.globals, slug).not.toContain(slug)
    expect(global.admin.preview, slug).toBeUndefined()
    expect(String(global.admin.description), slug).toContain('Saving changes the website straight away.')
  }
  expect(livePreview?.globals).toEqual(expect.arrayContaining(['home', 'about', 'services-page', 'blog-page']))
})

it('REQ-050 (#182, Q68): automatic saves by one person make one "draft saved" entry, listing every box they changed', async () => {
  await boss('PATCH', `/services/${id}?draft=true&autosave=true`, { title: 'Visa services' })
  await boss('PATCH', `/services/${id}?draft=true&autosave=true`, { tag: 'VISA' })
  await boss('PATCH', `/services/${id}?draft=true&autosave=true`, { tag: 'VISAS' })
  const all = await entries()
  expect(all).toHaveLength(1)
  expect(all[0]).toMatchObject({ action: 'draft saved', itemId: id })
  expect(all[0].fields?.sort()).toEqual(['Tag', 'Title'])
})

it('REQ-050 (#182): a Save draft click still makes its own entry', async () => {
  await boss('PATCH', `/services/${id}?draft=true&autosave=true`, { title: 'Visa help' })
  await boss('PATCH', `/services/${id}?draft=true`, { title: 'Visa support' })
  expect((await entries()).map((e) => e.action)).toEqual(['draft saved', 'draft saved'])
})

it('REQ-050 (#182): automatic saves of a page are grouped the same way', async () => {
  await boss('POST', '/globals/about?draft=true&autosave=true', { hero: { title: 'One' } })
  await boss('POST', '/globals/about?draft=true&autosave=true', { hero: { title: 'Two' } })
  const all = await entries()
  expect(all).toHaveLength(1)
  expect(all[0]).toMatchObject({ action: 'draft saved', area: 'About page' })
})

it('REQ-050 (#184): boxes sent in another order are not counted as a change', async () => {
  const card = { price: 100, priceLabel: 'From', tagline: 'Fast', icon: 'briefcase', features: [{ text: 'One' }] }
  const offer = (await boss('POST', '/services?draft=true', { title: 'Deal', type: 'offer', position: 2, card, _status: 'draft' })).body.doc
  await clear()
  const reversed = Object.fromEntries(Object.entries(offer.card as object).reverse())
  await boss('PATCH', `/services/${offer.id}?draft=true`, { title: 'Better deal', card: reversed })
  expect((await entries())[0].fields).toEqual(['Title'])
})
