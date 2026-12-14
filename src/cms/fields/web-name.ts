import type { CollectionBeforeValidateHook, TextField } from 'payload'

import { isAdminField } from '../access'

const LONGEST = 60

const toWebName = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // The accents, now separate from their letters.
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, LONGEST)
    .replace(/^-|-$/g, '')

/**
 * The part of a web address that names an item, such as `visa-services`. The CRM uses it too.
 * If left empty, it's made from the field called `from`. Only admins can change it once saved,
 * or nobody if it's `locked`.
 */
export const webName = ({ from, locked = false }: { from: string; locked?: boolean }): TextField => ({
  name: 'webName',
  label: 'Web name',
  type: 'text',
  required: true,
  unique: true,
  access: { update: locked ? () => false : isAdminField },
  admin: {
    position: 'sidebar',
    description: locked
      ? "The CRM stores this name, so it can't change once saved. Leave it empty to make it from the title."
      : 'Used in the web address, like visa-services. Leave it empty to make it from the title.',
  },
  hooks: {
    beforeDuplicate: [({ value }) => value && `${value.slice(0, LONGEST - 5)}-copy`],
    beforeValidate: [
      ({ data, value }) => {
        if (typeof value === 'string' && value.trim()) return value.trim()
        const source: unknown = data?.[from]
        return typeof source === 'string' && source.trim() ? toWebName(source) : value
      },
    ],
  },
  validate: (value: unknown) => {
    if (typeof value !== 'string' || !value) return 'Add a web name.'
    if (value.length > LONGEST) return `Use at most ${LONGEST} characters.`
    return (
      /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value) ||
      'Use only lowercase letters, numbers and single hyphens, like visa-services.'
    )
  },
})

/** ADR-0024 Q5: restoring an earlier version doesn't bring back the old value of these fields. */
export const keepWhenRestoring =
  (...names: string[]): CollectionBeforeValidateHook =>
  ({ data = {}, operation, originalDoc, req }) => {
    if (operation !== 'update') return data
    if (!req.context.restoresVersion && !req.context.isRestoringVersion) return data
    return { ...data, ...Object.fromEntries(names.map((name) => [name, originalDoc?.[name]])) }
  }
