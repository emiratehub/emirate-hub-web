import { expect, it } from 'vitest'

import { describeFields, mergeChanges } from '../../../src/cms/mcp/tools/content'

it('REQ-088: a change merges into groups field by field, and replaces a repeating list whole', () => {
  const current = { hero: { title: 'A', text: 'B' }, faq: [{ q: 1 }, { q: 2 }], seo: null }
  expect(mergeChanges(current, { hero: { text: 'C' }, faq: [{ q: 3 }], seo: { title: 'T' } })).toEqual({
    hero: { title: 'A', text: 'C' },
    faq: [{ q: 3 }],
    seo: { title: 'T' },
  })
  expect(mergeChanges(current, { hero: null })).toMatchObject({ hero: null })
})

it('REQ-088: the field description hides hidden fields and shows limits and choices', () => {
  expect(
    describeFields([
      { name: 'title', type: 'text', required: true, maxLength: 60, label: 'Title' },
      { name: 'secret', type: 'text', hidden: true },
      { name: 'kind', type: 'select', options: [{ label: 'Main', value: 'main' }, 'offer'] },
      { type: 'row', fields: [{ name: 'a', type: 'number' }] },
    ]),
  ).toEqual({
    title: { type: 'text', label: 'Title', required: true, maxLength: 60 },
    kind: { type: 'select', options: ['main', 'offer'] },
    a: { type: 'number' },
  })
})
