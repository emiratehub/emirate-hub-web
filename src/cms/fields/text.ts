import type { TextareaField, TextField } from 'payload'

type Options = { optional?: boolean; help?: string }

/** One line of text. Needed before publishing, unless it's `optional`. */
export const line = (name: string, label: string, { optional, help }: Options = {}): TextField => ({
  name,
  label,
  type: 'text',
  required: !optional,
  admin: { description: help },
})

/** A box for longer text. */
export const lines = (name: string, label: string, options?: Options): TextareaField => ({
  ...(line(name, label, options) as object),
  name,
  type: 'textarea',
})
