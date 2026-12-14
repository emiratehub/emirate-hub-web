import type { TextField } from 'payload'

import { isSafeLink } from '../links'
import { line } from './text'

type Options = Parameters<typeof line>[2]

const checked = (field: TextField, isGood: (value: string) => boolean, message: string): TextField => ({
  ...field,
  // The admin's error names only the box, so the format is shown next to it from the start.
  admin: { ...field.admin, description: field.admin?.description ?? message },
  hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)] },
  validate: (value: unknown) => {
    if (typeof value !== 'string' || !value) return !field.required || message
    return isGood(value) || message
  },
})

export const phoneNumber = (name: string, label: string, options?: Options) =>
  checked(
    line(name, label, options),
    (value) => /^\+[0-9][0-9 ]{6,18}$/.test(value),
    'Use the full number with its country code, like +971 50 000 0000.',
  )

/** A page on this site, such as `/about` or `/#contact-us`. */
export const sitePage = (name: string, label: string, options?: Options) =>
  checked(
    line(name, label, options),
    (value) => value.startsWith('/') && isSafeLink(value),
    'Use a page on this site, like /about.',
  )

export const webAddress = (name: string, label: string, options?: Options) =>
  checked(
    line(name, label, options),
    (value) => /^https:/i.test(value) && isSafeLink(value),
    'Use an address that starts with https://.',
  )
