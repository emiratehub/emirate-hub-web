import type { Field, GroupField } from 'payload'

type Switch = { shown?: boolean } | undefined

/**
 * REQ-009: one fixed part of a page, with a switch that shows or hides it. While it's off, its
 * boxes are hidden and not checked, but keep what's in them.
 */
export const section = (name: string, label: string, fields: Field[], help?: string): GroupField => ({
  name,
  label,
  type: 'group',
  // #204: one line on where the section shows and where its content comes from.
  ...(help && { admin: { description: help } }),
  fields: [
    { name: 'shown', label: 'Show this section', type: 'checkbox', defaultValue: true, admin: { description: 'Switched off, it keeps its text. Don\'t use it for anything private.' } },
    ...fields.map(
      (field) =>
        ({
          ...field,
          admin: { ...field.admin, condition: (_: unknown, siblings: Switch) => siblings?.shown !== false },
        }) as Field,
    ),
  ],
})
