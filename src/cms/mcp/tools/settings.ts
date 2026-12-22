import type { GlobalSlug } from 'payload'
import { z } from 'zod'

import { describeFields, mergeChanges } from './content'
import { asUser, log, refuse, text, type Tool } from './kit'

/**
 * REQ-093 (ADR-0031 Q110): admins can change the settings pages through Claude. They have no drafts, so a change
 * is live at once, as in the admin. The tracking IDs and the Google and Bing ownership codes stay in the admin.
 */
export const SETTINGS = {
  brand: 'Brand: logos, browser-tab icon and colours',
  'company-details': 'Company details: name, address, phone, email, opening hours, social links',
  'header-footer': 'Header and footer: menus, buttons and footer text',
  'search-tracking': 'Search and tracking: default search title and description, sharing picture, business details for search engines',
} as const satisfies Partial<Record<GlobalSlug, string>>

type Setting = keyof typeof SETTINGS
const settingNames = Object.keys(SETTINGS) as [Setting, ...Setting[]]

/** Fields Claude never reads or changes (Q110): they end up in every page's code or prove ownership to Google and Bing. */
export const LOCKED: Partial<Record<Setting, string[]>> = {
  'search-tracking': ['googleCode', 'bingCode', 'tagManager', 'analytics', 'pixel'],
}
const LOCKED_HELP = 'Tracking IDs and Google or Bing ownership codes can only be changed in the admin, under Search and tracking.'

type Data = Record<string, unknown>
const without = (data: Data, keys: string[] = []) => Object.fromEntries(Object.entries(data).filter(([k]) => !keys.includes(k)))
const SYSTEM = ['id', 'createdAt', 'updatedAt', 'globalType', '_status']

export const settingsTools: Tool[] = [
  {
    name: 'getSettings',
    roles: ['admin'],
    description: `Reads a settings page. ${Object.values(SETTINGS).join('. ')}. Linked pictures show as IDs.`,
    parameters: { settings: z.enum(settingNames), describe: z.boolean().optional().describe('True to get the fields with their labels and limits instead of the values') },
    handler: async (args, req) => {
      const { settings, describe } = args as { settings: Setting; describe?: boolean }
      const locked = LOCKED[settings]
      if (describe) {
        const fields = req.payload.config.globals.find((g) => g.slug === settings)!.fields
        log(req, 'getSettings', 'described', settings)
        return text({ fields: without(describeFields(fields), locked), note: 'Changes go live at once: settings have no drafts.' })
      }
      const doc = (await req.payload.findGlobal({ slug: settings, depth: 0, ...asUser(req) })) as unknown as Data
      log(req, 'getSettings', 'ok', settings)
      return text(without(doc, [...SYSTEM, ...(locked ?? [])]))
    },
  },
  {
    name: 'updateSettings',
    roles: ['admin'],
    description:
      'Changes a settings page. Send only the fields to change: sections are merged field by field, but a repeating list (such as menu links or social links) is replaced as a whole, so send all its rows. Live at once: settings have no drafts, so confirm the change with the person first.',
    parameters: { settings: z.enum(settingNames), changes: z.record(z.string(), z.unknown()) },
    handler: async (args, req) => {
      const { settings, changes } = args as { settings: Setting; changes: Data }
      const locked = LOCKED[settings] ?? []
      const asked = Object.keys(changes).filter((key) => locked.includes(key))
      if (asked.length) return refuse(`${asked.join(', ')}: ${LOCKED_HELP}`)
      const current = (await req.payload.findGlobal({ slug: settings, depth: 0, ...asUser(req) })) as unknown as Data
      // The locked fields go back exactly as they were.
      const data = without(mergeChanges(current, without(changes, SYSTEM)) as Data, SYSTEM)
      await req.payload.updateGlobal({ slug: settings, data: data as never, depth: 0, ...asUser(req) })
      log(req, 'updateSettings', 'saved', settings)
      return text({ settings, result: 'Saved. It is on the website now.' })
    },
  },
]
