import type { CollectionConfig } from 'payload'

import { binOrDelete, isAdmin, isStaff, unlessInBin } from '../access'
import { keepWhenRestoring, webName } from '../fields/web-name'
import { VERSIONS_KEPT } from '../publishing'

export const categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Category', plural: 'Categories' },
  admin: {
    group: 'Content',
    useAsTitle: 'title',
    listSearchableFields: ['title', 'webName'],
    defaultColumns: ['title', 'position'],
    description: 'The filters on the blog page. A new name shows on every post in the category.',
  },
  defaultSort: 'position',
  trash: true,
  versions: { maxPerDoc: VERSIONS_KEPT },
  access: {
    create: isStaff,
    read: unlessInBin,
    readVersions: isStaff,
    update: isStaff,
    delete: binOrDelete({ bin: isStaff, forGood: isAdmin }),
  },
  hooks: { beforeValidate: [keepWhenRestoring('webName')] },
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    webName({ from: 'title', changedBy: 'staff' }),
    {
      name: 'position',
      label: 'Position',
      type: 'number',
      required: true,
      min: 1,
      admin: { position: 'sidebar', step: 1 },
    },
  ],
}
