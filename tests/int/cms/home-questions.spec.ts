import { readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

import { home } from '../../../src/cms/globals/Home'

const faqFields = () => JSON.stringify(home.fields.find((f) => 'name' in f && f.name === 'faq'))

it('REQ-066 (#192, Q76): the home Questions have no picture, and their boxes are named for the new look', () => {
  expect(faqFields()).not.toContain('"name":"picture"')
  expect(faqFields()).toContain('"label":"Small label"')
})

it('REQ-066 (#192, Q76): the home page shows its questions with the same section as the Services page', () => {
  expect(readFileSync('app/(site)/page.tsx', 'utf8')).toMatch(/from "@\/components\/common\/Questions"/)
  expect(readFileSync('app/(site)/services/page.tsx', 'utf8')).toMatch(/from "@\/components\/common\/Questions"/)
})
