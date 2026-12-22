import type { Field } from 'payload'
import { expect, it } from 'vitest'

import { checkContent } from '../../../src/cms/mcp/tools/check'

const t = (text: string) => ({ type: 'text', text })
const p = (text: string) => ({ type: 'paragraph', children: [t(text)] })
const h = (level: number, text: string) => ({ type: 'heading', tag: `h${level}`, children: [t(text)] })
const link = (text: string, url: string) => ({ type: 'paragraph', children: [{ type: 'link', fields: { url }, children: [t(text)] }] })
const body = (...children: object[]) => ({ root: { type: 'root', children } })
const postFields: Field[] = [
  { name: 'title', type: 'text', required: true },
  { name: 'excerpt', type: 'textarea', required: true },
  { name: 'content', type: 'richText', required: true },
  { name: 'author', type: 'relationship', relationTo: 'authors', required: true },
]
/** n words, in sentences of 10. */
const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}${i % 10 === 9 || i === n - 1 ? '.' : ''}`).join(' ')
const sentence = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ') + '.'
const good = {
  title: 'Golden visa guide',
  webName: 'golden-visa-guide',
  excerpt: 'Everything a family needs to know about the UAE golden visa, from who can apply to what it costs.',
  author: 'a1',
  content: body(h(2, 'Who can apply'), p(words(20)), p(words(100)), p(words(100)), p(words(100))),
}
const check = (doc: object, slug = 'posts', fields = postFields) => checkContent({ slug, doc: doc as never, fields, titleEnding: 'Emirate Hub' })

it('REQ-096: a good post gets no warnings, and Google’s title and description are shown as the site builds them', () => {
  const result = check(good)
  expect(result.warnings).toEqual([])
  expect(result.googleTitle).toBe('Golden visa guide | Emirate Hub')
  expect(result.googleDescription).toBe(good.excerpt)
  expect(result.words).toBe(320) // Headings aren't counted.
  expect(result.note).toContain('only')
})

it('REQ-096: search title and description problems are named with their lengths', () => {
  const long = check({ ...good, seo: { title: 'A'.repeat(70), description: 'B'.repeat(170) } }).warnings
  expect(long).toContainEqual(expect.stringMatching(/^Search title: 84 characters/))
  expect(long).toContainEqual(expect.stringMatching(/^Search description: 170 characters/))
  expect(check({ ...good, excerpt: 'Too short.' }).warnings).toContainEqual(expect.stringMatching(/only 10 characters/))
  expect(check({ ...good, seo: { hideFromSearch: true } }).warnings).toContainEqual(expect.stringMatching(/Hidden from search engines/))
})

it('REQ-096: empty required fields, pictures with no description and placeholder text are named', () => {
  const doc = { ...good, author: null, image: { id: 'm1', filename: 'a.png', mimeType: 'image/png', alt: '' }, excerpt: `${good.excerpt} TODO` }
  const warnings = check(doc).warnings
  expect(warnings).toContainEqual('Publishing will be refused until these are filled in or fixed: author.')
  expect(warnings).toContainEqual(expect.stringMatching(/^Picture m1 has no description/))
  expect(warnings).toContainEqual(expect.stringMatching(/placeholder text: "TODO"/))
})

it('REQ-096: writing problems: short posts, skipped headings, vague or http links, long sentences and paragraphs', () => {
  const doc = { ...good, content: body(h(2, 'One'), h(4, 'Skipped'), link('click here', 'http://example.com'), p(`${sentence(40)} Short one.`), p(words(160))) }
  const warnings = check(doc).warnings
  expect(warnings).toContainEqual(expect.stringMatching(/heading 2 straight to heading 4/))
  expect(warnings).toContainEqual('Link to http://example.com uses http, not https.')
  expect(warnings).toContainEqual(expect.stringMatching(/Link text "click here"/))
  expect(warnings).toContainEqual(expect.stringMatching(/sentence\(s\) over 35 words/))
  expect(warnings).toContainEqual(expect.stringMatching(/1 paragraph\(s\) over 150 words/))
  expect(check({ ...good, content: body(p(words(50))) }).warnings).toContainEqual(expect.stringMatching(/Only 50 words/))
})

it('REQ-096: the home page uses the default title and description, with no ending', () => {
  const result = checkContent({ slug: 'home', doc: {}, fields: [], titleEnding: 'Emirate Hub', defaults: { title: 'Emirate Hub: business setup in Dubai', description: 'x'.repeat(100) } })
  expect(result.googleTitle).toBe('Emirate Hub: business setup in Dubai')
  expect(result.warnings).toEqual([])
})
