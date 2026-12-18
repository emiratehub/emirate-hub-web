import { phoneNumber, webAddress } from '../fields/checked-text'
import { picture } from '../fields/links-to'
import { line, lines } from '../fields/text'
import { adminSettings, everyone } from './admin-settings'

const open = (_: unknown, row: { closed?: boolean } | undefined) => !row?.closed
const time = (name: string, label: string) => {
  const field = line(name, label, { help: 'For example: 9:00 AM.' })
  return { ...field, admin: { ...field.admin, condition: open } }
}

/** One place for details that appear across the website. */
export const companyDetails = adminSettings({
  slug: 'company-details',
  label: 'Company details',
  description: 'Used everywhere these details appear.',
  read: everyone,
  fields: [
    line('name', 'Name'),
    line('legalName', 'Full company name'),
    lines('about', 'About the company', { help: 'Search engines read this.' }),
    phoneNumber('phone', 'Phone'),
    phoneNumber('whatsapp', 'WhatsApp number'),
    { name: 'email', label: 'Email', type: 'email', required: true },
    {
      name: 'address',
      label: 'Address',
      type: 'group',
      fields: [
        line('unit', 'Unit and floor'),
        line('building', 'Building'),
        line('area', 'Area and city'),
        line('country', 'Country'),
      ],
    },
    webAddress('mapLink', 'Google Maps link'),
    line('mapPlace', 'Place to show on the map', {
      help: 'What you would type into Google Maps, like the building and area.',
    }),
    {
      // REQ-076 (#174, ADR-0029 Q61): with the address, for search engines.
      type: 'row',
      fields: [
        { name: 'latitude', label: 'Map position: latitude', type: 'number', min: -90, max: 90, admin: { description: 'Optional. For example: 25.1857.' } },
        { name: 'longitude', label: 'Map position: longitude', type: 'number', min: -180, max: 180, admin: { description: 'Optional. For example: 55.2637.' } },
      ],
    },
    // #193 (ADR-0029 Q77): shown on the About page until a visitor opens the live map.
    picture('mapPicture', 'Map picture', {
      optional: true,
      help: 'A still picture of the map, shown on the About page until a visitor opens the live map, so Google gets nothing first. Make it with "npm run map:picture" and keep the OpenStreetMap credit on it. Empty: a "Show map" button on a plain box.',
    }),
    {
      name: 'hours',
      label: 'Opening hours',
      labels: { singular: 'Line', plural: 'Lines' },
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        line('days', 'Days', { help: 'For example: Mon – Fri.' }),
        { name: 'closed', label: 'Closed', type: 'checkbox', defaultValue: false },
        time('opens', 'Opens'),
        time('closes', 'Closes'),
      ],
    },
    {
      name: 'social',
      label: 'Social media',
      labels: { singular: 'Account', plural: 'Accounts' },
      type: 'array',
      fields: [
        {
          name: 'platform',
          label: 'Platform',
          type: 'select',
          required: true,
          options: [
            { label: 'LinkedIn', value: 'linkedin' },
            { label: 'Instagram', value: 'instagram' },
            { label: 'X (Twitter)', value: 'twitter' },
            { label: 'Facebook', value: 'facebook' },
            { label: 'YouTube', value: 'youtube' },
          ],
        },
        webAddress('link', 'Address'),
      ],
    },
  ],
})
