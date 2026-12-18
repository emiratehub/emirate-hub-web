import type { CollectionConfig } from 'payload'

import { binOrDelete, isAdmin, isStaff, unlessInBin } from '../access'
import { webAddress } from '../fields/checked-text'
import { pictures } from '../fields/links-to'
import { line } from '../fields/text'
import { VERSIONS_KEPT } from '../publishing'

/** REQ-082 (ADR-0029 Q36, Q37, Q50): the people who write posts, shown on each post they wrote. */
export const authors: CollectionConfig = {
  slug: 'authors',
  labels: { singular: 'Author', plural: 'Authors' },
  admin: {
    group: 'Content',
    useAsTitle: 'name',
    listSearchableFields: ['name', 'role'],
    defaultColumns: ['name', 'role'],
    description: 'The people who write posts. A change shows on every post they wrote.',
  },
  defaultSort: 'name',
  trash: true,
  versions: { maxPerDoc: VERSIONS_KEPT },
  access: {
    create: isStaff,
    read: unlessInBin,
    readVersions: isStaff,
    update: isStaff,
    delete: binOrDelete({ bin: isStaff, forGood: isAdmin }),
  },
  fields: [
    line('name', 'Name'),
    line('role', 'Job title', { optional: true }),
    ...pictures('photo', 'Photo', { optional: true }),
    { name: 'bio', label: 'Short bio', type: 'textarea', admin: { description: 'Two or three sentences, shown under the post.' } },
    webAddress('linkedIn', 'LinkedIn page', { optional: true, help: 'For example: https://www.linkedin.com/in/name.' }),
  ],
}
