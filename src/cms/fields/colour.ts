import type { TextField } from 'payload'

/** A colour code such as #E02126. `seeThrough` also allows two more digits, such as #0284C726. */
export const colour = ({
  name,
  label,
  defaultValue,
  description,
  seeThrough = false,
}: {
  name: string
  label: string
  defaultValue: string
  description?: string
  seeThrough?: boolean
}): TextField => ({
  name,
  label,
  type: 'text',
  required: true,
  defaultValue,
  admin: { description },
  hooks: {
    beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value)],
  },
  validate: (value: unknown) => {
    const pattern = seeThrough ? /^#([0-9A-F]{6}|[0-9A-F]{8})$/ : /^#[0-9A-F]{6}$/
    return (typeof value === 'string' && pattern.test(value)) || 'Use a colour code like #E02126.'
  },
})
