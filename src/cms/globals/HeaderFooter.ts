import type { ArrayField, TextField } from 'payload'

import { sitePage } from '../fields/checked-text'
import { pickServices } from '../fields/links-to'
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

/** #174 (ADR-0029 Q59): the website adds "©" and the current year, so they're never typed. */
const copyright: TextField = {
  ...line('copyright', 'Copyright line', { help: 'The website adds "©" and the current year in front. For example: Emirate Hub Corporate Services. All rights reserved.' }),
  validate: (value: unknown) =>
    typeof value !== 'string' || !/^\s*(©|\(c\)|\d{4}\b)/i.test(value) || 'Leave out "©" and the year. The website adds them, with the current year.',
}

export const headerFooter = adminSettings({
  slug: 'header-footer',
  label: 'Header and footer',
  description: 'Phone, email, address and social links come from Company details; both logos from Brand.',
  read: everyone,
  fields: [
    links('menu', 'Menu'),
    line('buttonText', 'Button text in the header'),
    lines('footerText', 'Text in the footer'),
    // #174 (ADR-0029 Q63): usually the same links as the menu, so they needn't be typed twice.
    { name: 'sameAsMenu', label: 'Quick links in the footer are the same as the menu', type: 'checkbox', defaultValue: true },
    { ...links('quickLinks', 'Quick links in the footer'), admin: { condition: (_: unknown, siblings: { sameAsMenu?: boolean }) => siblings?.sameAsMenu === false } },
    pickServices('footerServices', 'Services in the footer', { most: 8 }, { type: { not_equals: 'offer' } }),
    copyright,
  ],
})
