import type { Access, CollectionConfig } from 'payload'

import { binOrDelete, isAdmin, isStaff } from '../access'
import { cleanUploadedImage, hasText } from '../clean-image'

/**
 * The website shows images to everyone, except those in the bin. Only staff can list them. The
 * website's own server reads pictures linked from content (`readsForWebsite`, set only by
 * `src/web/read.ts`, never by a request from outside).
 */
const canRead: Access = (args) => {
  if (isStaff(args)) return true
  const forWebsite = args.isReadingStaticFile || args.req.context.readsForWebsite === true
  return forWebsite ? { deletedAt: { exists: false } } : false
}

export const media = ({ mediaDir }: { mediaDir: string }): CollectionConfig => ({
  slug: 'media',
  labels: { singular: 'Image', plural: 'Images' },
  admin: {
    group: 'Content',
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'updatedAt'],
    description: 'Pictures for the website: PNG, JPEG, WebP or AVIF, up to 10 MB.',
  },
  trash: true,
  access: {
    create: isStaff,
    read: canRead,
    update: isStaff,
    delete: binOrDelete({ bin: isStaff, forGood: isAdmin }), // ADR-0023 P8
  },
  upload: {
    staticDir: mediaDir, // Moves to S3 in Phase 6 (ADR-0015).
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/avif'],
    pasteURL: false, // So nobody can make the server fetch other addresses.
    imageSizes: [{ name: 'thumbnail', width: 300 }],
    adminThumbnail: 'thumbnail',
  },
  hooks: {
    beforeOperation: [cleanUploadedImage],
  },
  fields: [
    // REQ-050 (#62): set when something that uses this picture is saved. Never shown or sent. See `at-once.ts`.
    {
      name: 'usedAt',
      type: 'date',
      admin: { hidden: true, disableListColumn: true, disableListFilter: true },
      access: { read: () => false, create: () => false, update: () => false },
    },
    {
      name: 'alt',
      label: 'Alt text',
      type: 'text',
      required: true,
      validate: (value: unknown) =>
        hasText(value) || 'Describe the picture.',
      admin: { description: "Describe the picture for people who can't see it." },
    },
  ],
})
