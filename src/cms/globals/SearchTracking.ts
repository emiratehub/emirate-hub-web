import type { GroupField, TextField } from 'payload'

import { isAdmin } from '../access'
import { picture } from '../fields/links-to'
import { line, lines } from '../fields/text'
import { adminSettings } from './admin-settings'

type Tool = { name: string; label: string; pattern: RegExp; example: string }

/** The ID ends up inside a script on every page, so only the exact shape is accepted. */
const trackingTool = ({ name, label, pattern, example }: Tool): GroupField => ({
  name,
  label,
  type: 'group',
  fields: [
    { name: 'on', label: `Use ${label}`, type: 'checkbox', defaultValue: false },
    {
      name: 'code', // Not `id`: Payload drops a field with that name.
      label: 'ID',
      type: 'text',
      admin: { description: `For example: ${example}.` },
      hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)] },
      validate: (value: unknown, { siblingData }: { siblingData: { on?: boolean } }) => {
        if (!value && !siblingData?.on) return true
        return (typeof value === 'string' && pattern.test(value)) || `Use an ID like ${example}.`
      },
    },
  ],
})

/** A box that may be empty, but when filled must have the exact shape (it goes into every page's code). */
const shaped = (name: string, label: string, pattern: RegExp, example: string): TextField => ({
  name,
  label,
  type: 'text',
  admin: { description: `Optional. For example: ${example}.` },
  hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)] },
  validate: (value: unknown) => !value || (typeof value === 'string' && pattern.test(value)) || `Use the shape of ${example}.`,
})

/** Only admins can read this here. The website gets it from inside the app. */
export const searchTracking = adminSettings({
  slug: 'search-tracking',
  label: 'Search and tracking',
  description: 'Used when a page has no search details of its own, and for visitor numbers.',
  read: isAdmin,
  fields: [
    {
      // REQ-075 (ADR-0029 Q18): what every page uses when it has nothing of its own.
      type: 'collapsible',
      label: 'Defaults',
      fields: [
        line('siteName', 'Website name'),
        line('defaultTitle', 'Search title'),
        lines('defaultDescription', 'Search description'),
        picture('defaultShareImage', 'Sharing picture', { optional: true }),
        {
          ...line('titleEnding', 'Title ending', { help: 'Added once to every page title after " | ", for example: Emirate Hub.' }),
          validate: (value: unknown) => typeof value !== 'string' || !value.includes('|') || 'Leave out the "|"; the website adds it.',
        },
        shaped('xAccount', 'X account', /^@[A-Za-z0-9_]{1,15}$/, '@emiratehub'),
        shaped('googleCode', 'Google ownership code', /^[A-Za-z0-9_-]{10,100}$/, 'the code from the Google Search Console tag'),
        shaped('bingCode', 'Bing ownership code', /^[A-Za-z0-9]{10,100}$/, 'the code from the Bing Webmaster Tools tag'),
      ],
    },
    {
      // REQ-076 (ADR-0029 Q20): what search engines show about the business. Address and hours come from Company details.
      name: 'business',
      label: 'Business details for Google',
      type: 'group',
      admin: { description: 'The address, opening hours, phone and email come from Company details.' },
      fields: [
        {
          name: 'type',
          label: 'Type of business',
          type: 'select',
          required: true,
          defaultValue: 'ProfessionalService',
          options: [
            { label: 'Professional services', value: 'ProfessionalService' },
            { label: 'Accounting', value: 'AccountingService' },
            { label: 'Legal services', value: 'LegalService' },
            { label: 'Financial services', value: 'FinancialService' },
            { label: 'Local business (general)', value: 'LocalBusiness' },
          ],
        },
        {
          name: 'areas',
          label: 'Areas served',
          labels: { singular: 'Area', plural: 'Areas' },
          type: 'array',
          admin: { description: 'For example: Dubai, United Arab Emirates.' },
          fields: [{ name: 'name', label: 'Area', type: 'text', required: true }],
        },
        { name: 'latitude', label: 'Map position: latitude', type: 'number', min: -90, max: 90, admin: { description: 'Optional. For example: 25.1857.' } },
        { name: 'longitude', label: 'Map position: longitude', type: 'number', min: -180, max: 180, admin: { description: 'Optional. For example: 55.2637.' } },
      ],
    },
    {
      // REQ-073 (ADR-0029 Q16): the admin, the API and previews are always kept out; this adds more.
      type: 'collapsible',
      label: 'Search engines',
      fields: [
        {
          name: 'keepOut',
          label: 'Addresses to keep out of search engines',
          labels: { singular: 'Address', plural: 'Addresses' },
          type: 'array',
          admin: { description: 'Only on the live site. For example: /thank-you. The admin, the API and previews are always kept out.' },
          fields: [
            {
              name: 'address',
              label: 'Address',
              type: 'text',
              required: true,
              hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)] },
              validate: (value: unknown) =>
                (typeof value === 'string' && /^\/[A-Za-z0-9/_.*-]*$/.test(value)) || 'Start with "/", for example: /thank-you.',
            },
          ],
        },
      ],
    },
    trackingTool({ name: 'tagManager', label: 'Google Tag Manager', pattern: /^GTM-[A-Z0-9]{4,12}$/, example: 'GTM-ABC1234' }),
    trackingTool({ name: 'analytics', label: 'Google Analytics', pattern: /^G-[A-Z0-9]{6,14}$/, example: 'G-ABC1234567' }),
    trackingTool({ name: 'pixel', label: 'Meta Pixel', pattern: /^[0-9]{10,20}$/, example: '123456789012345' }),
  ],
})
