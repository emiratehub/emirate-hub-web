import type { CollectionConfig } from 'payload'

import { isAdmin, isStaff, publicOrStaff } from '../access'
import { seo } from '../fields/seo'
import { keepWhenRestoring, webName } from '../fields/web-name'
import { withDrafts } from '../publishing'

/** ADR-0024 Q11: editors change the text. Only admins add, unpublish or delete a page. */
export const legalPages: CollectionConfig = withDrafts(
  {
    slug: 'legal-pages',
    labels: { singular: 'Legal page', plural: 'Legal pages' },
    admin: {
      group: 'Content',
      useAsTitle: 'title',
      listSearchableFields: ['title', 'webName'],
      defaultColumns: ['title', 'updatedAt', '_status'],
      description: 'Privacy Policy and Terms.',
    },
    access: { create: isAdmin, read: publicOrStaff, update: isStaff, delete: isAdmin },
    hooks: { beforeValidate: [keepWhenRestoring('webName')] },
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'content', label: 'Text', type: 'richText', required: true },
      webName({ from: 'title' }),
      seo({ title: ['title'], path: '/{webName}' }),
    ],
  },
  { onlyAdminsUnpublish: true },
)
