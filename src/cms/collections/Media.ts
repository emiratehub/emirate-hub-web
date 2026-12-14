import { type Access, APIError, type CollectionConfig } from 'payload'

import { isAdmin, isStaff } from '../access'
import { cleanUploadedImage } from '../clean-image'

/** The website shows images to everyone, except those in the bin. Only staff can list them. */
const canRead: Access = (args) => {
  if (isStaff(args)) return true
  return args.isReadingStaticFile ? { deletedAt: { exists: false } } : false
}

/** ADR-0023 P8: editors can move an image to the bin. Only admins delete it for good. */
const canDelete: Access = (args) => {
  const movesToBin = Boolean(args.data?.deletedAt)
  return movesToBin ? isStaff(args) : isAdmin(args)
}

export const media = ({ mediaDir }: { mediaDir: string }): CollectionConfig => ({
  slug: 'media',
  labels: { singular: 'Image', plural: 'Images' },
  admin: {
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'updatedAt'],
    description: 'Pictures for the website: PNG, JPEG, WebP or AVIF, up to 10 MB.',
  },
  trash: true,
  access: {
    create: isStaff,
    read: canRead,
    update: isStaff,
    delete: canDelete,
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
    beforeValidate: [
      ({ data }) => {
        // Payload checks what's inside the file, but not that its name matches.
        if (data?.filename && !/\.(png|jpe?g|webp|avif)$/i.test(data.filename)) {
          throw new APIError('The file name must end in .png, .jpg, .jpeg, .webp or .avif.', 400)
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      label: 'Alt text',
      type: 'text',
      required: true,
      validate: (value: unknown) =>
        (typeof value === 'string' && value.trim() !== '') || 'Describe the picture.',
      admin: { description: "Describe the picture for people who can't see it." },
    },
  ],
})
