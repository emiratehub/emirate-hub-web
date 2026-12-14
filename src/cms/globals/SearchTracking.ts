import type { GroupField } from 'payload'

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

/** Only admins can read this here. The website gets it from inside the app. */
export const searchTracking = adminSettings({
  slug: 'search-tracking',
  label: 'Search and tracking',
  description: 'Used when a page has no search details of its own, and for visitor numbers.',
  read: isAdmin,
  fields: [
    line('siteName', 'Website name'),
    line('defaultTitle', 'Search title'),
    lines('defaultDescription', 'Search description'),
    picture('defaultShareImage', 'Sharing picture', { optional: true }),
    trackingTool({ name: 'tagManager', label: 'Google Tag Manager', pattern: /^GTM-[A-Z0-9]{4,12}$/, example: 'GTM-ABC1234' }),
    trackingTool({ name: 'analytics', label: 'Google Analytics', pattern: /^G-[A-Z0-9]{6,14}$/, example: 'G-ABC1234567' }),
    trackingTool({ name: 'pixel', label: 'Meta Pixel', pattern: /^[0-9]{10,20}$/, example: '123456789012345' }),
  ],
})
