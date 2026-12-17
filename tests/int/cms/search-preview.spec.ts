import type { LegalPage } from '../../../payload-types'
import { afterAll, beforeAll, expect, it } from 'vitest'

import { DESCRIPTION_LIMIT, previewOf, TITLE_LIMIT } from '../../../src/cms/search-preview'
import { type Cms, startCms, writing } from './helpers'

const base = { fallbackTitle: 'Privacy Policy', fallbackDescription: 'How we use your details.', path: '/privacy-policy', siteUrl: 'https://example.test', titleEnding: 'Sample' }

it('REQ-081: the counters warn above 60 and 160', () => {
  expect([TITLE_LIMIT, DESCRIPTION_LIMIT]).toEqual([60, 160])
  const fits = previewOf({ ...base, title: 'a'.repeat(51), description: 'b'.repeat(160) })
  expect(fits.title).toHaveLength(60) // 51 + " | Sample"
  expect([fits.titleTooLong, fits.descriptionTooLong]).toEqual([false, false])
  const long = previewOf({ ...base, title: 'a'.repeat(52), description: 'b'.repeat(161) })
  expect([long.titleTooLong, long.descriptionTooLong]).toEqual([true, true])
  expect([long.titleLength, long.descriptionLength]).toEqual([61, 161])
})

it('REQ-081: empty boxes preview the page\'s own text', () => {
  const preview = previewOf({ ...base, title: '  ', description: null })
  expect(preview).toMatchObject({ title: 'Privacy Policy | Sample', description: 'How we use your details.', url: 'example.test › privacy-policy' })
  expect(previewOf({ ...base, title: 'Own words', path: '/' }).url).toBe('example.test')
  expect(previewOf({ ...base, title: 'Home title', home: true }).title).toBe('Home title')
})

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

it('REQ-081: a too-long title still saves', async () => {
  const title = 'A title that is much too long for Google to show it all in its results'
  const saved = await cms.payload.create({
    collection: 'legal-pages',
    draft: false,
    data: { title: 'Terms', webName: 'terms', content: writing('Text') as LegalPage['content'], _status: 'published', seo: { title, description: 'd'.repeat(200) } },
  })
  expect(saved.seo?.title).toBe(title)
  expect(previewOf({ ...base, title, description: saved.seo?.description }).titleTooLong).toBe(true)
})
