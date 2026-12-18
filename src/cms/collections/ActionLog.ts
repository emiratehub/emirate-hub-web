import type { CollectionConfig } from 'payload'

import { isAdmin } from '../access'

export const ACTIONS = [
  'created',
  'changed',
  'draft saved',
  'published',
  'unpublished',
  'version restored',
  'binned',
  'restored',
  'deleted',
  'signed in',
  'signed out',
  'sign-in failed',
  'locked out',
  'unlocked',
  'password changed',
  'role changed',
  // #176 (ADR-0029 Q65): scheduled publishing.
  'scheduled',
  'schedule cancelled',
  'failed schedule dismissed',
] as const

const nobody = () => false

/** REQ-050: who did what. Entries are written by `record`, and nobody can change them. */
export const actionLog: CollectionConfig = {
  slug: 'action-log',
  labels: { singular: 'Log entry', plural: 'Action log' },
  admin: {
    group: 'Admin',
    useAsTitle: 'action',
    listSearchableFields: ['person', 'item', 'action'],
    defaultColumns: ['createdAt', 'person', 'action', 'area', 'item'],
    description: 'Who did what. Nobody can change these entries. Each one is deleted after 12 months.',
  },
  defaultSort: '-createdAt',
  lockDocuments: false,
  access: { create: nobody, read: isAdmin, update: nobody, delete: nobody },
  fields: [
    { name: 'action', type: 'select', required: true, index: true, options: [...ACTIONS] },
    // Text instead of a link to the account, so it stays readable after the account is deleted.
    { name: 'person', type: 'text', required: true, index: true },
    { name: 'area', type: 'text', required: true },
    { name: 'item', type: 'text' },
    { name: 'itemId', label: 'Item ID', type: 'text', index: true },
    { name: 'fields', label: 'What changed', type: 'text', hasMany: true },
    {
      // #176 (ADR-0029 Q66): only for lists with no Versions, such as Redirects and Accounts. Never a password.
      name: 'values',
      label: 'Old and new values',
      labels: { singular: 'Value', plural: 'Values' },
      type: 'array',
      fields: [
        { name: 'field', label: 'Box', type: 'text' },
        { name: 'before', label: 'Before', type: 'text' },
        { name: 'after', label: 'After', type: 'text' },
      ],
    },
    { name: 'expiresAt', label: 'Deleted on', type: 'date', required: true },
  ],
}
