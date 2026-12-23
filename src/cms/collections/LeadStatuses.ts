import { APIError, type CollectionConfig, type Payload } from 'payload'

import { record } from '../action-log/record'
import { isAdmin } from '../access'
import { colour } from '../fields/colour'
import { keepWhenRestoring, webName } from '../fields/web-name'
import { VERSIONS_KEPT } from '../publishing'

const refuse = (message: string) => new APIError(message, 400, null, true)

/**
 * REQ-042: the CRM gives every new enquiry the default status, so there must always be exactly one.
 * Nobody can delete a status, because Payload can't see which ones the CRM's enquiries use.
 */
export const leadStatuses: CollectionConfig = {
  slug: 'lead-statuses',
  labels: { singular: 'Lead status', plural: 'Lead statuses' },
  admin: {
    // #297: CRM admins manage statuses in the CRM's Settings now (ADR-0032), so the list is hidden here.
    // The code, data and REQ-042 rules stay, in case it is wanted back.
    hidden: true,
    group: 'Company',
    useAsTitle: 'title',
    defaultColumns: ['title', 'position', 'outcome', 'isDefault', 'isActive'],
    description: 'The steps an enquiry goes through in the CRM. Changes here apply as soon as you save.',
  },
  defaultSort: 'position',
  versions: { maxPerDoc: VERSIONS_KEPT },
  access: { create: isAdmin, read: isAdmin, readVersions: isAdmin, update: isAdmin, delete: () => false },
  hooks: {
    beforeValidate: [keepWhenRestoring('webName', 'isDefault')],
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        const after = { ...originalDoc, ...data }
        const others = { isDefault: { equals: true }, id: { not_equals: originalDoc?.id } }
        if (operation === 'create' && !after.isDefault) {
          const { totalDocs } = await req.payload.count({
            collection: 'lead-statuses',
            where: { isDefault: { equals: true } },
            req,
          })
          if (totalDocs) return data
          after.isDefault = true
        }
        if (originalDoc?.isDefault && !after.isDefault) {
          throw refuse('There must be a default status. Make another one the default instead.')
        }
        if (after.isDefault && !after.isActive) {
          throw refuse("The default status can't be switched off. Make another one the default first.")
        }
        if (after.isDefault && !originalDoc?.isDefault) {
          // Before this one is saved, because the database allows only one. See `allowOneDefault`.
          const where = operation === 'create' ? { isDefault: others.isDefault } : others
          const { docs: losing } = await req.payload.db.find<{ id: string; title: string }>({ collection: 'lead-statuses', where, pagination: false, req })
          await req.payload.db.updateMany({ collection: 'lead-statuses', where, data: { isDefault: false }, req })
          // REQ-050: this change skips the usual hooks, so it is logged here, naming each status that lost it.
          for (const status of losing)
            await record(req, { action: 'changed', area: 'Lead statuses', item: status.title, itemId: String(status.id), fields: ['Default for new enquiries'] })
        }
        return { ...data, isDefault: after.isDefault }
      },
    ],
  },
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    webName({ from: 'title', changedBy: 'nobody' }),
    {
      name: 'position',
      label: 'Position',
      type: 'number',
      required: true,
      min: 1,
      admin: { position: 'sidebar', step: 1, description: 'The order of the columns in the CRM.' },
    },
    {
      name: 'outcome',
      label: 'Outcome',
      type: 'select',
      required: true,
      defaultValue: 'none',
      options: [
        { label: 'Still open', value: 'none' },
        { label: 'Won', value: 'won' },
        { label: 'Lost', value: 'lost' },
      ],
      admin: { description: "Used for the CRM's win rate." },
    },
    {
      name: 'isDefault',
      label: 'Default for new enquiries',
      type: 'checkbox',
      defaultValue: false,
      hooks: { beforeDuplicate: [() => false] },
      admin: {
        position: 'sidebar',
        description: 'To change the default, tick this on another status. It replaces this one.',
      },
    },
    {
      name: 'isActive',
      label: 'In use',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        position: 'sidebar',
        description: 'Switch off a status you no longer need. Move its enquiries to another one in the CRM first.',
      },
    },
    { name: 'description', label: 'When to use it', type: 'textarea' },
    {
      name: 'colours',
      label: 'Colours in the CRM',
      type: 'group',
      admin: { description: 'Use colour codes like #38BDF8.' },
      fields: [
        colour({ name: 'main', label: 'Main colour', defaultValue: '#38BDF8' }),
        ...[
          { name: 'background', label: 'Background', defaultValue: '#0284C726' },
          { name: 'border', label: 'Border', defaultValue: '#38BDF84D' },
          { name: 'text', label: 'Text', defaultValue: '#FFFFFF' },
        ].map((field) => colour({ ...field, seeThrough: true })),
      ],
    },
  ],
}

/** Makes the database refuse a second default, even if two admins save at the same moment. */
export const allowOneDefault = (payload: Payload) =>
  payload.db.collections['lead-statuses'].collection.createIndex(
    { isDefault: 1 },
    { name: 'one_default', unique: true, partialFilterExpression: { isDefault: true } },
  )
