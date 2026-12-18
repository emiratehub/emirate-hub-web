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
  // #174 (ADR-0029 Q64): one section per job, in the order people look for them.
  fields: [
    {
      // REQ-075 (ADR-0029 Q18): what every page uses when it has nothing of its own.
      type: 'collapsible',
      label: 'Search results and sharing',
      admin: { description: 'Used when a page has no search details of its own.' },
      fields: [
        // REQ-075 (#174, ADR-0029 Q60): left empty, these use Company details → Name.
        line('siteName', 'Website name', { optional: true, help: 'Leave empty to use the name in Company details.' }),
        {
          ...line('titleEnding', 'Title ending', {
            optional: true,
            help: 'Added once to every page title after " | ". Leave empty to use the name in Company details.',
          }),
          validate: (value: unknown) => typeof value !== 'string' || !value.includes('|') || 'Leave out the "|"; the website adds it.',
        },
        line('defaultTitle', 'Search title'),
        lines('defaultDescription', 'Search description'),
        picture('defaultShareImage', 'Sharing picture', { optional: true }),
        shaped('xAccount', 'X account', /^@[A-Za-z0-9_]{1,15}$/, '@emiratehub'),
      ],
    },
    {
      // REQ-076 (ADR-0029 Q20): what search engines show about the business. Address, map position and hours come from Company details.
      name: 'business',
      label: 'Business details for Google',
      type: 'group',
      admin: { description: 'The address, map position, opening hours, phone and email come from Company details.' },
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
      ],
    },
    {
      // REQ-073 (ADR-0029 Q16): the admin, the API and previews are always kept out; this adds more.
      type: 'collapsible',
      label: 'Pages kept out of search engines',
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
    {
      type: 'collapsible',
      label: 'Search engine ownership',
      admin: { description: 'Codes that prove to Google and Bing that the website is yours.' },
      fields: [
        shaped('googleCode', 'Google ownership code', /^[A-Za-z0-9_-]{10,100}$/, 'the code from the Google Search Console tag'),
        shaped('bingCode', 'Bing ownership code', /^[A-Za-z0-9]{10,100}$/, 'the code from the Bing Webmaster Tools tag'),
      ],
    },
    {
      type: 'collapsible',
      label: 'Visitor tracking',
      admin: { description: 'Only used after a visitor accepts cookies.' },
      fields: [
        trackingTool({ name: 'tagManager', label: 'Google Tag Manager', pattern: /^GTM-[A-Z0-9]{4,12}$/, example: 'GTM-ABC1234' }),
        trackingTool({ name: 'analytics', label: 'Google Analytics', pattern: /^G-[A-Z0-9]{6,14}$/, example: 'G-ABC1234567' }),
        trackingTool({ name: 'pixel', label: 'Meta Pixel', pattern: /^[0-9]{10,20}$/, example: '123456789012345' }),
      ],
    },
  ],
})
