import type { GlobalConfig } from 'payload'

import { isStaff, publicPageOrStaff } from '../access'
import { pictures } from '../fields/links-to'
import { section } from '../fields/section'
import { seo } from '../fields/seo'
import { line, lines } from '../fields/text'
import { pageWithDrafts } from '../publishing'

export const about: GlobalConfig = pageWithDrafts({
  slug: 'about',
  label: 'About page',
  admin: { group: 'Pages', description: 'The About page, top to bottom. The address, phone and map picture are in Company details.' },
  access: { read: publicPageOrStaff, update: isStaff },
  fields: [
    section('hero', 'Top banner', [
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      lines('text', 'Text'),
      line('cardTitle', 'Card heading'),
      lines('cardText', 'Card text'),
      ...pictures('topLeft', 'Picture (top left)'),
      ...pictures('bottomLeft', 'Picture (bottom left)'),
      ...pictures('topRight', 'Picture (top right)'),
      ...pictures('bottomRight', 'Picture (bottom right)'),
    ], 'The heading, text and four pictures at the top of the About page.'),
    section('vision', 'Vision and mission', [
      line('title', 'Heading'),
      lines('subtitle', 'Text under the heading'),
      line('visionTitle', 'Vision heading'),
      lines('visionText', 'Vision text'),
      line('missionTitle', 'Mission heading'),
      lines('missionText', 'Mission text'),
      ...pictures('first', 'Picture 1'),
      ...pictures('second', 'Picture 2'),
      ...pictures('third', 'Picture 3'),
      ...pictures('fourth', 'Picture 4'),
    ], 'The part under the top banner, with three pictures.'),
    section('location', 'Office location', [
      line('badge', 'Small label', {
        help: 'The address, opening hours and map come from Company details.',
      }),
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      lines('text', 'Text'),
      line('buttonText', 'Map button text'),
      line('addressLabel', 'Label above the address'),
      line('hoursLabel', 'Label above the opening hours'),
      line('accessLabel', 'Label above getting there'),
      line('accessTitle', 'Getting there (heading)'),
      lines('accessText', 'Getting there (text)'),
      lines('mapNote', 'Note before the map loads', { help: 'Says the map comes from Google, which may set cookies.' }),
      line('showMap', 'Show map button'),
    ], 'The map at the bottom. The address and map picture are in Company details.'),
    seo({ title: ['hero.title', 'hero.highlight'], path: '/about' }),
  ],
})
