import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Account', plural: 'Accounts' },
  admin: {
    useAsTitle: 'email',
    description: 'People who can sign in here. These are separate from CRM accounts.',
  },
  auth: true,
  fields: [],
}
