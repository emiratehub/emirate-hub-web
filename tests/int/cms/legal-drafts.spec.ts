import { afterAll, beforeAll, expect, it } from 'vitest'

import { fillDraft, LEGAL_DRAFTS, loadLegalDrafts } from '../../../src/cms/legal-drafts'
import { type Cms, startCms, writing } from './helpers'
import type { LegalPage } from '../../../payload-types'

const company = {
  name: 'Sample', legalName: 'Sample Company LLC', phone: '+971 00 000 0000', email: 'hello@example.test',
  address: { unit: 'Unit 1', building: 'Sample Tower', area: 'Sample Area, Dubai', country: 'AE' },
  about: 'We help.', whatsapp: '+971 00 000 0000', mapLink: 'https://maps.example.test', mapPlace: 'Sample Tower',
  hours: [{ days: 'Mon – Fri', opens: '9:00 AM', closes: '6:00 PM' }],
} as never

it('REQ-083: each draft is filled from Company details and starts with the qualified-check warning', async () => {
  for (const draft of LEGAL_DRAFTS) {
    const text = fillDraft(await draft.markdown(), company)
    expect(text.startsWith('**Draft: needs checking by someone qualified before publishing (N6).**')).toBe(true)
    expect(text).toContain('Sample Company LLC')
    expect(text).toContain('Unit 1, Sample Tower, Sample Area, Dubai')
    expect(text).toContain('hello@example.test')
    expect(text).not.toMatch(/\{\{|\}\}/)
  }
})

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
  await cms.payload.updateGlobal({ slug: 'company-details', data: company })
})
afterAll(() => cms?.stop())

it('REQ-083: the starter Privacy Policy and Terms load as unpublished drafts', async () => {
  // An earlier draft of the same page gets the new text as its latest draft.
  const earlier = await cms.payload.create({ collection: 'legal-pages', draft: true, data: { title: 'Privacy Policy', content: writing('Old') as LegalPage['content'], _status: 'draft' } })

  expect(await loadLegalDrafts(cms.payload)).toEqual(['Privacy Policy', 'Terms and Conditions'])
  const pages = await cms.payload.find({ collection: 'legal-pages', draft: true, sort: 'title' })
  expect(pages.docs.map((p) => [p.title, p._status])).toEqual([['Privacy Policy', 'draft'], ['Terms and Conditions', 'draft']])
  expect(pages.docs[0].id).toBe(earlier.id)
  expect(JSON.stringify(pages.docs[0].content)).toContain('needs checking by someone qualified')
  expect(JSON.stringify(pages.docs[1].content)).toContain('Law and courts')
  // Nothing is published, so visitors see neither.
  expect((await cms.call('GET', '/legal-pages')).body.docs).toEqual([])
})
