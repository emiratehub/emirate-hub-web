import type { CollectionConfig, PayloadRequest, Where } from 'payload'

import { isAdmin } from '../access'
import { isSafeLink } from '../links'

/** The address of a page on this site, as a redirect's "from": no query, no trailing slash. */
export const cleanPath = (value: string) => {
  const trimmed = value.trim().split(/[?#]/)[0]
  return trimmed.length > 1 ? trimmed.replace(/\/+$/, '') : trimmed
}

const SITE_PATH = /^\/[A-Za-z0-9\-._~/%]*$/

/**
 * #163: follows the other redirects from `to`. Returns the path round, if it comes back to `from`,
 * or null when it ends anywhere else.
 */
const loopBack = async (req: PayloadRequest, to: string, from: string, self?: number | string) => {
  const route = [from, to]
  let at = to
  for (let step = 0; step < 50; step++) {
    const where: Where = { and: [{ from: { equals: at } }, ...(self ? [{ id: { not_equals: self } }] : [])] }
    const [next] = (await req.payload.find({ collection: 'redirects', where, limit: 1, depth: 0, overrideAccess: true, req })).docs
    if (!next || !next.to.startsWith('/')) return null
    at = cleanPath(next.to)
    route.push(at)
    if (at === from) return route
  }
  return null
}

/** REQ-080 (ADR-0029 Q32, Q33): old addresses that send visitors on. Admins only. */
export const redirects: CollectionConfig = {
  slug: 'redirects',
  labels: { singular: 'Redirect', plural: 'Redirects' },
  admin: {
    group: 'Admin',
    useAsTitle: 'from',
    listSearchableFields: ['from', 'to'],
    defaultColumns: ['from', 'to', 'permanent'],
    description: 'Sends visitors from an old address to a new one. Renaming a published service or post adds one by itself.',
  },
  defaultSort: 'from',
  access: { create: isAdmin, read: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    {
      name: 'from',
      label: 'From',
      type: 'text',
      required: true,
      unique: true,
      admin: { description: 'An address on this site, like /old-page.' },
      hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? cleanPath(value) : value)] },
      validate: (value: unknown) =>
        (typeof value === 'string' && SITE_PATH.test(value) && value !== '/' && !/^\/(admin|api|_next)(\/|$)/.test(value)) ||
        'Use an address on this site, like /old-page. Not the home page, the admin or the API.',
    },
    {
      name: 'to',
      label: 'To',
      type: 'text',
      required: true,
      admin: { description: 'A page on this site, like /services, or a full address starting with https://.' },
      hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)] },
      validate: async (value: unknown, { siblingData, req, id }: { siblingData: { from?: string }; req: PayloadRequest; id?: number | string }) => {
        if (typeof value !== 'string' || !((value.startsWith('/') || /^https:\/\//i.test(value)) && isSafeLink(value))) {
          return 'Use a page on this site, like /services, or an address starting with https://.'
        }
        if (cleanPath(value) === siblingData.from) return 'A redirect cannot send visitors to the same address.'
        const loop = siblingData.from && value.startsWith('/') ? await loopBack(req, cleanPath(value), siblingData.from, id) : null
        return !loop || `This makes a loop: ${loop.join(' → ')}. Visitors would never arrive.`
      },
    },
    {
      name: 'permanent',
      label: 'Permanent',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'Untick for a short-term redirect, like a campaign. Search engines then keep the old address.' },
    },
  ],
}

/**
 * REQ-080 (Q32): a published page moved from one address to another. Adds a redirect from the old one,
 * points every redirect that went to the old address at the new one (no chains), and drops any
 * redirect from the new address (no loops).
 */
export const addMoveRedirect = async (req: PayloadRequest, from: string, to: string) => {
  const { payload } = req
  const all = { collection: 'redirects' as const, overrideAccess: true, req, depth: 0 }
  await payload.delete({ ...all, where: { from: { equals: to } } })
  await payload.update({ ...all, where: { to: { equals: from } }, data: { to } })
  const existing = await payload.find({ ...all, where: { from: { equals: from } }, limit: 1 })
  if (existing.docs[0]) await payload.update({ ...all, id: existing.docs[0].id, data: { to, permanent: true } })
  else await payload.create({ ...all, data: { from, to, permanent: true } })
}
