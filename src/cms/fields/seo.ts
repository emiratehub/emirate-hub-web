import type { Field, GroupField } from 'payload'

import { picture } from './links-to'

/** ADR-0024 Q12: what search engines and shared links show. Empty boxes use the page's own text. */
export const seo = (condition?: NonNullable<Field['admin']>['condition']): GroupField => ({
  name: 'seo',
  label: 'Search and sharing',
  type: 'group',
  admin: {
    condition,
    description: 'What people see on Google and in shared links. Empty boxes use the text on the page.',
  },
  fields: [
    { name: 'title', label: 'Search title', type: 'text' },
    { name: 'description', label: 'Search description', type: 'textarea' },
    { name: 'shareTitle', label: 'Sharing title', type: 'text' },
    { name: 'shareDescription', label: 'Sharing text', type: 'textarea' },
    picture('shareImage', 'Sharing picture', { optional: true }),
    { name: 'hideFromSearch', label: 'Hide from search engines', type: 'checkbox', defaultValue: false },
  ],
})
