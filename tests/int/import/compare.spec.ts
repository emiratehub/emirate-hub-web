import { expect, it } from 'vitest'

import { missingTexts } from '../../../src/import/compare'

const hero = { _id: 'h', _type: 'emirateHomeHero', subheading: 'Best "value" & more', buttonColor: '#fff', description: 'Gone' }

it('REQ-020: finds copied Sanity text that is missing from Payload, and ignores dropped fields', () => {
  expect(missingTexts([hero], [{ hero: { subheading: 'Best "value" & more' } }])).toEqual(['emirateHomeHero.description: Gone'])
  expect(missingTexts([hero], [{ subheading: 'Best "value" & more', text: 'Gone' }])).toEqual([])
})

it('leaves out fields the import reshapes on purpose, but not other categories', () => {
  const blog = { _id: 'b', _type: 'emirateBlogSettings', categories: [{ label: 'All Articles' }, { label: 'Tax' }] }
  const navbar = { _id: 'n', _type: 'emirateNavbar', whatsappUrl: 'https://wa.me/1', navLinks: [{ name: 'Call' }] }
  expect(missingTexts([blog, navbar], [])).toEqual(['emirateBlogSettings.categories[].label: Tax', 'emirateNavbar.navLinks[].name: Call'])
})

it('REQ-020 (#178): the copyright line is checked without its "©" and year, as the import keeps it', () => {
  const footer = { _id: 'f', _type: 'emirateFooter', copyrightText: '© 2026 Emirate Hub. All rights reserved.' }
  expect(missingTexts([footer], [{ copyright: 'Emirate Hub. All rights reserved.' }])).toEqual([])
  expect(missingTexts([footer], [{ copyright: 'Someone else.' }])).toEqual(['emirateFooter.copyrightText: Emirate Hub. All rights reserved.'])
})
