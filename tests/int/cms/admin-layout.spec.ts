import { readFileSync } from 'node:fs'
import path from 'node:path'

import type { CollapsibleField, Field } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { rowTitle } from '../../../src/cms/admin/row-title'
import { addStaff, type Cms, startCms } from './helpers'

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

type Found = { where: string; field: Field; parent?: Field }
const walk = (fields: Field[], where: string, parent?: Field): Found[] =>
  fields.flatMap((field) => {
    // Payload's own hidden fields, such as picture sizes and sign-in sessions, never show in the admin.
    const admin = field.admin as { hidden?: boolean; disabled?: boolean } | undefined
    if (('hidden' in field && field.hidden) || admin?.hidden || admin?.disabled) return []
    const name = 'name' in field && field.name ? field.name : field.type
    const here = { where: `${where}.${name}`, field, parent }
    const inner = 'fields' in field ? walk(field.fields, here.where, field) : []
    return [here, ...inner]
  })
const everything = () =>
  [...cms.payload.config.collections, ...cms.payload.config.globals]
    // Payload's own lists, such as its job queue, are not part of the admin editors use.
    .filter(({ slug }) => !slug.startsWith('payload-'))
    .flatMap(({ slug, fields }) => walk(fields, slug))

it('REQ-085: every collapsible section in the admin starts closed', () => {
  const open = everything().filter(({ field }) => field.type === 'collapsible' && !field.admin?.initCollapsed)
  expect(open.map(({ where }) => where)).toEqual([])
})

it('REQ-085: every section box (group) sits in its own collapsible that starts closed and carries its label', () => {
  const groups = everything().filter(({ field }) => field.type === 'group')
  expect(groups.length).toBeGreaterThan(20)
  // #186: a box with no label of its own that only holds closed sections is just a container for saved data.
  const container = (field: Field) => field.type === 'group' && field.label === false && field.fields.every((f) => f.type === 'collapsible')
  const loose = groups.filter(
    ({ field, parent }) =>
      !container(field) &&
      (parent?.type !== 'collapsible' || parent.fields.length !== 1 || !(parent as CollapsibleField).label || ('label' in field && field.label !== false)),
  )
  expect(loose.map(({ where }) => where)).toEqual([])
})

it('REQ-085: every repeating list starts with its rows closed, each showing a title', () => {
  const arrays = everything().filter(({ field }) => field.type === 'array')
  expect(arrays.length).toBeGreaterThan(10)
  const open = arrays.filter(({ field }) => field.type === 'array' && (!field.admin?.initCollapsed || !field.admin?.components?.RowLabel))
  expect(open.map(({ where }) => where)).toEqual([])
})

it('REQ-085: the saved content keeps its shape, so the Home page still has its sections by name', () => {
  const home = cms.payload.config.globals.find((g) => g.slug === 'home')!
  const names = walk(home.fields, 'home').filter(({ field }) => field.type === 'group').map(({ field }) => ('name' in field ? field.name : ''))
  expect(names).toEqual(expect.arrayContaining(['hero', 'pricing', 'services', 'contact', 'testimonials', 'blog', 'faq', 'seo']))
})

it('REQ-085: a closed row shows its first words, or its kind and number when it has none', () => {
  expect(rowTitle({ id: 'x', question: '  How long does a licence take?  ', answer: 'About a week.' }, 'Question', 0)).toBe('How long does a licence take?')
  expect(rowTitle({ label: 'أرسل طلبك الآن وسيتواصل معك فريق المستشارين لدينا خلال يومين وأكثر من ذلك بكثير' }, 'Row', 1)).toBe('أرسل طلبك الآن وسيتواصل معك فريق المستشارين لدينا خلال يومين…')
  expect(rowTitle({ id: 'x', text: '' }, 'Line', 2)).toBe('Line 03')
  expect(rowTitle(undefined, 'Card', 0)).toBe('Card 01')
})

it('REQ-085: a closed row follows its list\'s own field order, whatever order the values arrive in', () => {
  const faq = { id: 'x', answer: 'About a week.', question: 'How long does it take?' }
  expect(rowTitle(faq, 'Question', 0, ['question', 'answer'])).toBe('How long does it take?')
  const home = cms.payload.config.globals.find((g) => g.slug === 'home')!
  const questions = walk(home.fields, 'home').find(({ field }) => field.type === 'array' && field.name === 'questions')!.field
  const label = questions.type === 'array' ? questions.admin?.components?.RowLabel : undefined
  expect(label).toMatchObject({ clientProps: { singular: 'Question', from: ['question', 'answer'] } })
})

it('REQ-050, REQ-085 (#172): the action log still names a changed section by its label, not its inner name', async () => {
  const { boss } = await addStaff(cms)
  const card = { tagline: 'For new firms', icon: 'briefcase', priceLabel: 'Starting at', price: 3999, features: [{ text: 'A licence' }] }
  const { body } = await boss('POST', '/services', { title: 'Mainland deal', type: 'offer', position: 1, card, _status: 'published' })
  await boss('PATCH', `/services/${body.doc.id}`, { card: { ...card, price: 4999 }, _status: 'published' })
  const { docs } = await cms.payload.find({ collection: 'action-log', where: { itemId: { equals: body.doc.id } }, sort: '-createdAt', limit: 1 })
  expect(docs[0].fields).toEqual(['Price card'])
})

describe('long word lists in sections (#186)', () => {
  const words = (slug: string) => {
    const global = cms.payload.config.globals.find((g) => g.slug === slug)!
    return global.fields.find((f) => 'name' in f && f.name === 'words') as Field & { label?: unknown; fields: Field[] }
  }
  const sections = (group: { fields: Field[] }) =>
    group.fields.map((f) => (f.type === 'collapsible' ? { label: f.label, labels: f.fields.map((x) => ('label' in x ? x.label : '')) } : null))
  const names = (group: { fields: Field[] }): string[] =>
    group.fields.flatMap((f) => (f.type === 'collapsible' ? names(f) : 'name' in f ? [f.name] : []))

  it('REQ-085 (#186, Q71): the Services page words sit in "On the services list" and "On each service page"', () => {
    const group = words('services-page')
    expect(group.label).toBe(false)
    expect(sections(group).map((s) => s?.label)).toEqual(['On the services list', 'On each service page'])
    expect(JSON.stringify(sections(group))).not.toMatch(/Services list:|Service page:/)
    // Saved content keeps its shape.
    expect(names(group).sort()).toEqual([
      'additionalButtonText', 'additionalFeaturesHeading', 'allServices', 'backLink', 'consultNote', 'detailsButton', 'detailsLink', 'enquireButton',
      'helpBadge', 'helpButton', 'helpText', 'helpTitle', 'includedLabel', 'mainButtonText', 'mainFeaturesHeading', 'moreBadge',
      'moreHeading', 'overviewHeading', 'pictureLabel', 'stepsHeading', 'stepsText',
    ])
  })

  it('REQ-085 (#186, Q72): the Blog page words sit in "On the blog list", "On each post" and "Sharing"', () => {
    const group = words('blog-page')
    expect(group.label).toBe(false)
    expect(sections(group).map((s) => s?.label)).toEqual(['On the blog list', 'On each post', 'Sharing'])
    expect(JSON.stringify(sections(group))).not.toMatch(/Blog list:|Post:/)
    expect(names(group)).toHaveLength(34)
  })

  it('REQ-085 (#188): a box that only holds sections shows no spacing or lines of its own', () => {
    for (const slug of ['services-page', 'blog-page']) expect((words(slug).admin as { className?: string } | undefined)?.className, slug).toBe('section-container')
    const css = readFileSync(path.resolve('app/(payload)/custom.css'), 'utf8')
    expect(css).toMatch(/\.group-field\.section-container\s*\{[^}]*margin-left:\s*0;[^}]*margin-right:\s*0;[^}]*padding:\s*0[^}]*border:\s*0/)
    expect(readFileSync(path.resolve('app/(payload)/layout.tsx'), 'utf8')).toContain("import './custom.css'")
  })

  it('REQ-085 (#186, Q73): Site text names the breadcrumb', () => {
    const global = cms.payload.config.globals.find((g) => g.slug === 'site-text')!
    expect(JSON.stringify(global.fields)).toContain('"label":"Breadcrumb (the path at the top of a page)"')
  })
})
