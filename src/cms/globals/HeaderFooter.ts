import type { ArrayField } from 'payload'

import { sitePage } from '../fields/checked-text'
import { pictures, pickServices } from '../fields/links-to'
import { line, lines } from '../fields/text'
import { adminSettings, everyone } from './admin-settings'

const links = (name: string, label: string): ArrayField => ({
  name,
  label,
  labels: { singular: 'Link', plural: 'Links' },
  type: 'array',
  required: true,
  minRows: 1,
  fields: [line('label', 'Text'), sitePage('page', 'Page', { help: 'For example: /about.' })],
})

export const headerFooter = adminSettings({
  slug: 'header-footer',
  label: 'Header and footer',
  description: 'Phone, email, address and social links come from Company details.',
  read: everyone,
  fields: [
    ...pictures('logo', 'Logo in the header'),
    ...pictures('footerLogo', 'Logo in the footer'),
    links('menu', 'Menu'),
    line('buttonText', 'Button text in the header'),
    lines('footerText', 'Text in the footer'),
    links('quickLinks', 'Quick links in the footer'),
    pickServices('footerServices', 'Services in the footer', { most: 8 }, { type: { not_equals: 'offer' } }),
    line('copyright', 'Copyright line'),
  ],
})
