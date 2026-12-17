import type { CollectionBeforeValidateHook, FieldAccess, TextField } from 'payload'

import { isAdminField } from '../access'

const LONGEST = 60
const ROOM_FOR_COPY = '-copy-99'.length

/** The shape every web name has. C2: the website turns away any other address unread. */
export const isWebName = (value: string) => value.length <= LONGEST && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)

/** Payload's rule for making a web name from a title. Letters outside a to z, such as Arabic, are dropped. */
export const toWebName = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // The accents, now separate from their letters.
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, LONGEST)
    .replace(/^-|-$/g, '')

const CHANGED_BY: Record<'admins' | 'nobody' | 'staff', { access: FieldAccess; help: string }> = {
  admins: { access: isAdminField, help: 'Used in the web address. Only admins can change it once saved.' },
  nobody: { access: () => false, help: "The CRM stores this name, so it can't change once saved." },
  staff: { access: () => true, help: 'Used in the web address. Changing it later breaks links to it.' },
}

/**
 * The part of a web address that names an item, such as `visa-services`. The CRM uses it too.
 * If left empty, it's made from the field called `from`. `changedBy` says who
 * can change it once saved.
 */
export const webName = ({
  from,
  changedBy = 'admins',
}: {
  from: string
  changedBy?: keyof typeof CHANGED_BY
}): TextField => ({
  name: 'webName',
  label: 'Web name',
  type: 'text',
  required: true,
  unique: true,
  // A draft can be saved without one, so whoever finishes it can still give it one.
  access: { update: (args) => !args.doc?.webName || CHANGED_BY[changedBy].access(args) },
  admin: {
    position: 'sidebar',
    description: `${CHANGED_BY[changedBy].help} Use lowercase letters, numbers and hyphens, or leave it empty to make it from the title.`,
  },
  hooks: {
    beforeDuplicate: [
      async ({ collection, req, value }) => {
        if (!value || !collection) return undefined
        const start = `${value.slice(0, LONGEST - ROOM_FOR_COPY).replace(/-$/, '')}-copy`
        const isTaken = (name: string) =>
          req.payload.db.findOne({ collection: collection.slug, where: { webName: { equals: name } }, req })
        let name = start
        for (let n = 2; await isTaken(name); n++) name = `${start}-${n}`
        return name
      },
    ],
    beforeValidate: [
      ({ data, value }) => {
        if (typeof value === 'string' && value.trim()) return value.trim()
        const source: unknown = data?.[from]
        return typeof source === 'string' && source.trim() ? toWebName(source) || undefined : value || undefined
      },
    ],
  },
  validate: (value: unknown) => {
    if (typeof value !== 'string' || !value) return 'Add a web name.'
    if (value.length > LONGEST) return `Use at most ${LONGEST} characters.`
    return isWebName(value) || 'Use only lowercase letters, numbers and single hyphens, like visa-services.'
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
