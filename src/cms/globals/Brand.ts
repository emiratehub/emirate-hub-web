import { colour } from '../fields/colour'
import { adminSettings, everyone } from './admin-settings'

/** ADR-0011: the only colours on the website. Defaults are today's most used ones. */
export const brand = adminSettings({
  slug: 'brand',
  label: 'Brand',
  description: 'The colours of the whole website. Use colour codes like #E02126.',
  read: everyone,
  fields: [
    {
      name: 'readability',
      type: 'ui',
      admin: { components: { Field: '/src/cms/fields/contrast-warning#ContrastWarning' } },
    },
    colour({ name: 'primary', label: 'Brand red', defaultValue: '#E02126', description: 'Buttons and coloured words.' }),
    colour({ name: 'heading', label: 'Headings', defaultValue: '#111827' }),
    colour({ name: 'text', label: 'Text', defaultValue: '#4B5563' }),
    colour({ name: 'quietText', label: 'Quiet text', defaultValue: '#6B7280', description: 'Small print and hints.' }),
    colour({ name: 'textOnDark', label: 'Text on dark backgrounds', defaultValue: '#D1D5DB' }),
    colour({ name: 'white', label: 'White', defaultValue: '#FFFFFF', description: 'Cards, and text on buttons.' }),
    colour({ name: 'darkBackground', label: 'Dark background', defaultValue: '#000000' }),
    colour({ name: 'warmBackground', label: 'Warm light background', defaultValue: '#FAF9F6' }),
    colour({ name: 'coolBackground', label: 'Cool light background', defaultValue: '#F8F6FB' }),
    colour({ name: 'lines', label: 'Lines and borders', defaultValue: '#E2E8F0' }),
  ],
})
