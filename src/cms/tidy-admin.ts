import type { CollapsibleField, Config, Field, GroupField } from 'payload'

const ROW_TITLE = '/src/cms/admin/RowTitle#RowTitle'
/** The kinds of box whose words can name a row. */
const WORDS = new Set(['text', 'textarea', 'email', 'select'])

type Labels = { singular?: unknown } | undefined
const singularOf = (labels: Labels, label: unknown) =>
  typeof labels?.singular === 'string' ? labels.singular : typeof label === 'string' ? label : 'Row'

/** A section box becomes a collapsible that starts closed. Its saved data keeps the same shape. */
const folded = (group: GroupField): Field => {
  if (group.label === false) {
    // #188: a box with no label that only holds sections is just where the data is saved, so it shows no
    // spacing or lines of its own (`app/(payload)/custom.css`).
    const container = group.fields.every((field) => field.type === 'collapsible')
    const admin = container ? { ...group.admin, className: 'section-container' } : group.admin
    return { ...group, admin, fields: tidy(group.fields) } as Field
  }
  const { condition, description, ...rest } = group.admin ?? {}
  const label = group.label ?? ('name' in group ? group.name : 'Section')
  return {
    type: 'collapsible',
    label,
    admin: { initCollapsed: true, condition, description },
    // The label moves to the collapsible; `custom.label` keeps it for the action log (#172).
    fields: [{ ...group, label: false, custom: { ...group.custom, label }, admin: rest, fields: tidy(group.fields) } as Field],
  } as CollapsibleField
}

const tidyField = (field: Field): Field => {
  if (field.type === 'group') return folded(field)
  if (field.type === 'collapsible') return { ...field, admin: { ...field.admin, initCollapsed: true }, fields: tidy(field.fields) } as Field
  if (field.type === 'row') return { ...field, fields: tidy(field.fields) }
  if (field.type === 'array') {
    const components = field.admin?.components
    const from = field.fields.flatMap((inner) => ('name' in inner && WORDS.has(inner.type) ? [inner.name] : []))
    const RowLabel = components?.RowLabel ?? { path: ROW_TITLE, clientProps: { singular: singularOf(field.labels, field.label), from } }
    return { ...field, admin: { ...field.admin, initCollapsed: true, components: { ...components, RowLabel } }, fields: tidy(field.fields) }
  }
  return field
}

const tidy = (fields: Field[]): Field[] => fields.map(tidyField)

/**
 * REQ-085 (ADR-0029 Q58): a tidy admin. Every section and every repeating row starts closed, and a
 * closed row shows its first words. Only the admin's layout changes: no field is renamed or moved.
 */
export const withTidyAdmin = (config: Config): Config => ({
  ...config,
  collections: config.collections?.map((collection) => ({ ...collection, fields: tidy(collection.fields) })),
  globals: config.globals?.map((global) => ({ ...global, fields: tidy(global.fields) })),
})
