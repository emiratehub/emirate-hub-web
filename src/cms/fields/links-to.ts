import type { CollectionSlug, Field, RelationshipField, UploadField, Where } from 'payload'

import { notInBin } from '../access'

type Options = { help?: string; optional?: boolean }
type Many = Options & { most: number }

/** Only published items, so a page never points to something visitors can't see. */
const published: Where = { _status: { equals: 'published' } }

const pick = (
  name: string,
  label: string,
  relationTo: CollectionSlug,
  { help, optional }: Options,
  where: Where = {},
) => ({
  name,
  label,
  type: 'relationship' as const,
  relationTo,
  required: !optional,
  filterOptions: { and: [published, where] },
  admin: { description: help },
})

/**
 * ADR-0024 Q3: what a button's enquiries are for. It's always needed, because the CRM refuses an
 * enquiry without a service it knows.
 */
export const enquiryService = (): RelationshipField =>
  pick('service', 'Service or offer', 'services', {
    help: 'The CRM shows this name on enquiries from this button.',
  })

/** REQ-011: the cards show the title, text and picture of each service. */
export const pickServices = (name: string, label: string, { most, ...options }: Many, where?: Where): RelationshipField => ({
  ...pick(name, label, 'services', options, where),
  hasMany: true,
  minRows: options.optional ? undefined : 1,
  maxRows: most,
})

export const pickPosts = (name: string, label: string, { most, ...options }: Many): RelationshipField => ({
  ...pick(name, label, 'posts', options),
  hasMany: true,
  maxRows: most,
})

export const pickPost = (name: string, label: string, options: Options): RelationshipField =>
  pick(name, label, 'posts', options)

export const picture = (name: string, label: string, { help, optional }: Options = {}): UploadField => ({
  name,
  label,
  type: 'upload',
  relationTo: 'media',
  required: !optional,
  filterOptions: notInBin, // An earlier version can still point to a picture that was binned since.
  admin: { description: help },
})

/**
 * REQ-072 (Q22): a picture place with optional phone and tablet pictures beside it, `<name>Phone` and
 * `<name>Tablet`. Empty ones use the main picture, around its focus point.
 */
export const pictures = (name: string, label: string, options: Options = {}): Field[] => [
  picture(name, label, options),
  {
    type: 'collapsible',
    label: `${label}: other screens`,
    admin: { initCollapsed: true, description: 'Optional. Without them, phones and tablets get the picture above.' },
    fields: [
      picture(`${name}Phone`, 'Phone picture (up to 767 pixels wide)', { optional: true }),
      picture(`${name}Tablet`, 'Tablet picture (768 to 1023 pixels wide)', { optional: true }),
    ],
  },
]
