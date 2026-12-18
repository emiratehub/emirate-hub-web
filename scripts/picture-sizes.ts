/**
 * `npm run pictures:sizes` (REQ-072, #203): makes the smaller copies for pictures uploaded before they
 * existed (#129), using Payload's own resizing. Each picture keeps its file name and focus point. Pictures
 * that already have every copy they are wide enough for are left alone, so it is safe to run again.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { loadEnvConfig } from '@next/env'
import { getPayload, type Payload } from 'payload'

import type { Media } from '../payload-types'
import { STORED_FILE } from '../src/cms/clean-image'

type Size = { name: string; width?: number }

/** The copies a picture this wide should have that it does not. */
const missing = (picture: Media, sizes: Size[]) => {
  const made = (picture.sizes ?? {}) as Record<string, { filename?: string | null } | undefined>
  return sizes.filter((size) => (!size.width || (picture.width ?? 0) >= size.width) && !made[size.name]?.filename)
}

export const makeMissingSizes = async (payload: Payload) => {
  const upload = payload.collections.media.config.upload
  const sizes = (upload.imageSizes ?? []) as Size[]
  const folder = upload.staticDir ?? ''
  const result = { made: [] as (string | number)[], failed: [] as { id: string | number; reason: string }[] }
  const { docs } = await payload.find({ collection: 'media', pagination: false, depth: 0, trash: true })
  for (const picture of docs as Media[]) {
    if (!picture.filename || missing(picture, sizes).length === 0) continue
    try {
      const data = await readFile(path.join(folder, picture.filename))
      await payload.update({
        collection: 'media',
        id: picture.id,
        data: {},
        file: { data, mimetype: picture.mimeType ?? 'image/jpeg', name: picture.filename, size: data.length },
        overwriteExistingFiles: true,
        context: { [STORED_FILE]: true },
        trash: true,
      })
      result.made.push(picture.id)
    } catch (error) {
      result.failed.push({ id: picture.id, reason: (error as Error).message })
    }
  }
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  loadEnvConfig(process.cwd())
  const run = async () => {
    const { default: config } = await import('../payload.config')
    const payload = await getPayload({ config })
    const { made, failed } = await makeMissingSizes(payload)
    console.log(`Made the smaller copies for ${made.length} picture(s).`)
    for (const { id, reason } of failed) console.error(`Picture ${id}: ${reason}`)
    process.exit(failed.length ? 1 : 0)
  }
  run().catch((error: Error) => {
    console.error(error.message)
    process.exit(1)
  })
}
