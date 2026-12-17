import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { RichTextBody, type RichTextData } from '../../../src/web/rich-text'

const text = (value: string) => ({ type: 'text', version: 1, text: value, format: 0, mode: 'normal', style: '', detail: 0 })
const linkTo = (value: unknown) => ({
  type: 'link',
  version: 3,
  direction: 'ltr',
  format: '',
  indent: 0,
  fields: { linkType: 'internal', newTab: false, doc: { relationTo: 'services', value } },
  children: [text('our visa service')],
})
const body = (...children: object[]) =>
  ({ root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: [{ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, children }] } }) as unknown as RichTextData
const html = (data: RichTextData) => renderToStaticMarkup(createElement(RichTextBody, { data }))

it('REQ-066: a link in the writing box to a published item goes to its page', () => {
  expect(html(body(text('See '), linkTo({ id: 's1', webName: 'visas' })))).toMatch(/<a [^>]*href="\/services\/visas"[^>]*>our visa service<\/a>/)
})

it('REQ-066: a link in the writing box to an unpublished item shows as plain text', () => {
  // A visitor can't read the item, so Payload gives only its ID.
  const shown = html(body(text('See '), linkTo('s1')))
  expect(shown).toContain('See our visa service')
  expect(shown).not.toContain('<a')
})
