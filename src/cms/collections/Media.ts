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
    listSearchableFields: ['alt', 'filename'],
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
    staticDir: mediaDir, // On the disk unless S3_BUCKET is set (ADR-0030 Q98, see config.ts).
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/avif'],
    pasteURL: false, // So nobody can make the server fetch other addresses.
    // REQ-072 (Q24, Q25): smaller WebP copies for each screen, and nothing wider than 2560 pixels. #251: 1080 too, so a
    // phone with a 2x screen (about 780 pixels) never falls back to the full-size original.
    imageSizes: [
      { name: 'thumbnail', width: 300 },
      ...[480, 768, 1080, 1280, 1920].map((width) => ({
        name: `w${width}`,
        width, // Left out for a smaller picture, which is never enlarged.
        formatOptions: { format: 'webp' as const, options: { quality: 80 } },
      })),
    ],
    resizeOptions: { width: 2560, withoutEnlargement: true },
    focalPoint: true, // Q26: one focus point, kept in view on every screen.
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
