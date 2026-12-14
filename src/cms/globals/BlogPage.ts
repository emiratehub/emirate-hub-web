import type { GlobalConfig } from 'payload'

import { isStaff, publicPageOrStaff } from '../access'
import { pickPost } from '../fields/links-to'
import { section } from '../fields/section'
import { seo } from '../fields/seo'
import { line, lines } from '../fields/text'
import { pageWithDrafts } from '../publishing'

export const blogPage: GlobalConfig = pageWithDrafts({
  slug: 'blog-page',
  label: 'Blog page',
  admin: { group: 'Pages', description: 'The posts themselves are in the Posts list.' },
  access: { read: publicPageOrStaff, update: isStaff },
  fields: [
    section('hero', 'Top banner', [
      line('badge', 'Small label'),
      line('title', 'Heading (first part)'),
      line('highlight', 'Heading (coloured part)'),
      line('subtitle', 'Line under the heading'),
      lines('text', 'Text'),
      {
        name: 'stats',
        label: 'Figures',
        labels: { singular: 'Figure', plural: 'Figures' },
        type: 'array',
        maxRows: 4,
        fields: [line('value', 'Figure', { help: 'For example: 3-5 Days.' }), line('label', 'What it means')],
      },
    ]),
    pickPost('highlightedPost', 'Post to show first', {
      optional: true,
      help: 'Leave it empty to show the newest first.',
    }),
    seo(),
  ],
})
