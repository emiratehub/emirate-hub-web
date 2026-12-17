import type { CollectionConfig } from 'payload'

import { binOrDelete, isAdmin, isStaff, notInBin, publicOrStaff } from '../access'
import { pictures } from '../fields/links-to'
import { seo } from '../fields/seo'
import { keepWhenRestoring, webName } from '../fields/web-name'
import { withDrafts } from '../publishing'

export const posts: CollectionConfig = withDrafts({
  slug: 'posts',
  labels: { singular: 'Post', plural: 'Posts' },
  admin: {
    group: 'Content',
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'publishedOn', '_status'],
  },
  defaultSort: '-publishedOn',
  access: {
    create: isStaff,
    read: publicOrStaff,
    update: isStaff,
    delete: binOrDelete({ bin: isStaff, forGood: isAdmin }),
  },
  hooks: {
    beforeValidate: [keepWhenRestoring('webName', 'publishedOn')],
    beforeChange: [
      ({ data, originalDoc }) => {
        const after = { ...originalDoc, ...data }
        if (after._status !== 'published' || after.publishedOn) return data
        return { ...data, publishedOn: new Date().toISOString() }
      },
    ],
  },
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    {
      name: 'excerpt',
      label: 'Short summary',
      type: 'textarea',
      required: true,
      admin: { description: 'Shown on the blog page and under the title.' },
    },
    ...pictures('image', 'Main picture'),
    {
      name: 'content',
      label: 'Post',
      type: 'richText',
      required: true,
      admin: { description: 'The reading time is worked out for you.' },
    },
    {
      name: 'keyPoints',
      label: 'Key points',
      labels: { singular: 'Point', plural: 'Points' },
      type: 'array',
      fields: [{ name: 'text', label: 'Text', type: 'text', required: true }],
    },
    { name: 'quote', label: 'Highlighted quote', type: 'textarea' },
    webName({ from: 'title', changedBy: 'staff' }),
    {
      name: 'category',
      label: 'Category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      filterOptions: notInBin,
      admin: { position: 'sidebar' },
    },
    {
      name: 'publishedOn',
      label: 'Date shown',
      type: 'date',
      admin: { position: 'sidebar', description: 'Filled in the first time you publish.' },
    },
    { name: 'tags', label: 'Tags', type: 'text', hasMany: true, admin: { position: 'sidebar' } },
    {
      name: 'author',
      label: 'Author',
      type: 'group',
      fields: [
        { name: 'name', label: 'Name', type: 'text', required: true },
        { name: 'role', label: 'Job title', type: 'text' },
        ...pictures('picture', 'Picture', { optional: true }),
      ],
    },
    seo({ title: ['title'], description: 'excerpt', path: '/blog/{webName}' }),
  ],
})
