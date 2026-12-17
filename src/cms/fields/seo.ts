import type { Field, GroupField } from 'payload'

import type { PreviewSource } from '../admin/SearchPreviewBox'
import { picture } from './links-to'

/** ADR-0024 Q12: what search engines and shared links show. Empty boxes use the page's own text. */
export const seo = (preview: PreviewSource, condition?: NonNullable<Field['admin']>['condition']): GroupField => ({
  name: 'seo',
  label: 'Search and sharing',
  type: 'group',
  admin: {
    condition,
    description: 'What people see on Google and in shared links. Empty boxes use the text on the page.',
  },
  fields: [
    {
      // REQ-081 (ADR-0029 Q34, Q35): a Google-style preview with counters that warn but never block a save.
      name: 'preview',
      type: 'ui',
      admin: { components: { Field: { path: '/src/cms/admin/SearchPreview#SearchPreview', serverProps: { source: preview } } } },
    },
    { name: 'title', label: 'Search title', type: 'text' },
    { name: 'description', label: 'Search description', type: 'textarea' },
    { name: 'shareTitle', label: 'Sharing title', type: 'text' },
    { name: 'shareDescription', label: 'Sharing text', type: 'textarea' },
    picture('shareImage', 'Sharing picture', { optional: true }),
    { name: 'hideFromSearch', label: 'Hide from search engines', type: 'checkbox', defaultValue: false },
    // REQ-074 (ADR-0029 Q17): unticked, the page stays reachable but leaves the sitemap.
    { name: 'inSitemap', label: 'Show in sitemap', type: 'checkbox', defaultValue: true },
    {
      // REQ-075 (ADR-0029 Q19): empty means the page's own address.
      name: 'canonical',
      label: 'Canonical address',
      type: 'text',
      admin: { description: 'Optional. Only when another address holds the main copy of this page, for example /services or https://….' },
      hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)] },
      validate: (value: unknown) =>
        !value || (typeof value === 'string' && /^(\/[^\s]*|https:\/\/[^\s]+)$/.test(value)) || 'Use an address starting with "/" or "https://".',
    },
  ],
})
