import type { CollapsibleField, Field } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { type Cms, startCms } from './helpers'

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

const LISTS = ['services', 'posts', 'testimonials', 'media', 'categories', 'authors', 'redirects', 'legal-pages', 'users', 'action-log']

describe('finding things in the admin (#204)', () => {
  it('REQ-015: each list searches more than its title, and only boxes that exist', () => {
    for (const slug of LISTS) {
      const collection = cms.payload.config.collections.find((c) => c.slug === slug)!
      const searched = collection.admin.listSearchableFields ?? []
      expect(searched.length, slug).toBeGreaterThan(1)
      const names = new Set(collection.flattenedFields.map((field) => field.name))
      for (const name of searched) expect(names.has(name), `${slug}: ${name}`).toBe(true)
    }
  })

  it('REQ-015: a search finds a review by its words, not only its name', async () => {
    await cms.payload.create({ collection: 'testimonials', data: { name: 'Sam', company: 'Teal Trading', role: 'Owner', quote: 'They sorted our golden visa in a week.', rating: 5 } as never, draft: true })
    const { docs } = await cms.payload.find({ collection: 'testimonials', draft: true, where: { or: (cms.payload.config.collections.find((c) => c.slug === 'testimonials')!.admin.listSearchableFields ?? []).map((name) => ({ [name]: { like: 'golden visa' } })) } })
    expect(docs.map((doc) => doc.name)).toEqual(['Sam'])
  })
})

describe('help on the big screens (#204)', () => {
  it('REQ-015: Home, About, Testimonials and Posts say at the top what they are for', () => {
    const global = (slug: string) => cms.payload.config.globals.find((g) => g.slug === slug)!.admin.description
    const list = (slug: string) => cms.payload.config.collections.find((c) => c.slug === slug)!.admin.description
    for (const description of [global('home'), global('about'), list('testimonials'), list('posts')]) expect(description).toBeTruthy()
  })

  it('REQ-015: every section of Home, About and the Services page says where it shows', () => {
    for (const slug of ['home', 'about', 'services-page']) {
      const all: Field[] = []
      const walk = (fields: Field[]) =>
        fields.forEach((field) => {
          all.push(field)
          if ('fields' in field) walk(field.fields)
          if (field.type === 'tabs') field.tabs.forEach((tab) => walk(tab.fields))
        })
      walk(cms.payload.config.globals.find((g) => g.slug === slug)!.fields as Field[])
      // Each section shows as a folding box (src/cms/tidy-admin.ts), which carries its help line.
      const hasSwitch = (field: Field) => field.type === 'group' && field.fields.some((inner) => 'name' in inner && inner.name === 'shown')
      const sections = all.filter((field): field is CollapsibleField => field.type === 'collapsible' && field.fields.some(hasSwitch))
      expect(sections.length, slug).toBeGreaterThan(0)
      for (const section of sections) expect(section.admin?.description, `${slug}: ${String(section.label)}`).toBeTruthy()
    }
  })
})
