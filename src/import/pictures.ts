import path from 'node:path'

import { ALT_TEXT } from './alt-text'
import type { Copy } from './copy'
import { ref, type Item } from './run'

/** REQ-024: the pictures Sanity's content uses, and the stock photos the site shows. */

export const pictureRef = (id: string) => ref(`picture:${id}`)
export const stockRef = (id: string) => ref(`stock:${id}`)

const described = (id: string) => {
  const alt = ALT_TEXT[id]
  if (!alt) throw new Error(`The picture ${id} has no description in src/import/alt-text.ts.`)
  return alt
}

export const pictures = (copy: Copy): Item[] => [
  ...copy.manifest.pictures.map((picture) => ({
    source: `picture:${picture.id}`,
    collection: 'media' as const,
    data: { alt: described(picture.id) },
    file: {
      path: path.join(copy.folder, picture.file),
      name: picture.originalFilename ?? path.basename(picture.file),
      sha256: picture.sha256,
    },
  })),
  ...copy.manifest.stockPhotos.map((photo) => ({
    source: `stock:${photo.id}`,
    collection: 'media' as const,
    data: { alt: described(photo.id) },
    file: { path: path.join(copy.folder, photo.file), name: `${photo.id}.jpg`, sha256: photo.sha256 },
  })),
]
