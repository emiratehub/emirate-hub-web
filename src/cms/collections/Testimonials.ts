import type { CollectionConfig } from 'payload'

import { binOrDelete, isAdmin, isStaff, publicOrStaff } from '../access'
import { pictures } from '../fields/links-to'
import { withDrafts } from '../publishing'

const percent = (name: string, label: string) => ({
  name,
  label,
  type: 'number' as const,
  required: true,
  min: 0,
  max: 100,
  defaultValue: 50,
})

export const testimonials: CollectionConfig = withDrafts({
  slug: 'testimonials',
  labels: { singular: 'Testimonial', plural: 'Testimonials' },
  admin: {
    group: 'Content',
    useAsTitle: 'name',
    defaultColumns: ['name', 'company', '_status'],
    description: 'Reviews from customers. Published ones show on the home page, oldest first.',
    listSearchableFields: ['name', 'company', 'role', 'quote'],
  },
  access: {
    create: isStaff,
    read: publicOrStaff,
    update: isStaff,
    delete: binOrDelete({ bin: isStaff, forGood: isAdmin }),
  },
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true },
    { name: 'role', label: 'Job title', type: 'text' },
    { name: 'company', label: 'Company', type: 'text' },
    { name: 'quote', label: 'What they said', type: 'textarea', required: true },
    ...pictures('picture', 'Picture', { optional: true }),
    {
      name: 'rating',
      label: 'Stars',
      type: 'select',
      required: true,
      defaultValue: '5',
      options: ['1', '2', '3', '4', '5'],
      admin: { position: 'sidebar' },
    },
    {
      name: 'place',
      label: 'Place on the home page',
      type: 'group',
      admin: { description: 'Where the picture sits in the section, in percent.' },
      fields: [{ type: 'row', fields: [percent('fromLeft', 'From the left'), percent('fromTop', 'From the top')] }],
    },
  ],
})
