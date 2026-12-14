import type { GlobalConfig } from 'payload'

import { isStaff, publicPageOrStaff } from '../access'
import { picture } from '../fields/links-to'
import { section } from '../fields/section'
import { seo } from '../fields/seo'
import { line, lines } from '../fields/text'
import { pageWithDrafts } from '../publishing'

export const about: GlobalConfig = pageWithDrafts({
  slug: 'about',
  label: 'About page',
  admin: { group: 'Pages' },
  access: { read: publicPageOrStaff, update: isStaff },
  fields: [
    section('hero', 'Top banner', [
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      lines('text', 'Text'),
      line('cardTitle', 'Card heading'),
      lines('cardText', 'Card text'),
      picture('topLeft', 'Picture (top left)'),
      picture('bottomLeft', 'Picture (bottom left)'),
      picture('topRight', 'Picture (top right)'),
      picture('bottomRight', 'Picture (bottom right)'),
    ]),
    section('vision', 'Vision and mission', [
      line('title', 'Heading'),
      lines('subtitle', 'Text under the heading'),
      line('visionTitle', 'Vision heading'),
      lines('visionText', 'Vision text'),
      line('missionTitle', 'Mission heading'),
      lines('missionText', 'Mission text'),
      picture('first', 'Picture 1'),
      picture('second', 'Picture 2'),
      picture('third', 'Picture 3'),
      picture('fourth', 'Picture 4'),
    ]),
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
    ]),
    seo(),
  ],
})
