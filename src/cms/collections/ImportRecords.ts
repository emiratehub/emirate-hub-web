import type { CollectionConfig } from 'payload'

import { isAdmin } from '../access'

const nobody = () => false

/**
 * REQ-021 (ADR-0025): which Payload item each Sanity item became, so running the import again
 * updates the same items. Only the import writes here, straight to the database. Not in the menu.
 */
export const importRecords: CollectionConfig = {
  slug: 'import-records',
  labels: { singular: 'Import record', plural: 'Import records' },
  admin: { hidden: true, useAsTitle: 'source' },
  lockDocuments: false,
  access: { create: nobody, read: isAdmin, update: nobody, delete: nobody },
  fields: [
    // Such as `leadStatus:<Sanity ID>`, or `emirateHomeFaq:<Sanity ID>` for a page.
    { name: 'source', type: 'text', required: true, unique: true, index: true },
    { name: 'list', type: 'text', required: true },
    { name: 'itemId', type: 'text', required: true },
    // What was imported last time, so an unchanged item is left alone.
    { name: 'fingerprint', type: 'text', required: true },
    // When Payload last saved the item, so a change made by hand is noticed.
    { name: 'importedAt', type: 'date', required: true },
    // For a picture: the checksum of the file imported, so a changed file is noticed.
    { name: 'file', type: 'text' },
  ],
}
