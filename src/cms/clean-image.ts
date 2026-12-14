import { APIError, type CollectionBeforeOperationHook } from 'payload'
import sharp from 'sharp'

/** High enough that nobody sees a difference. PNG loses nothing. */
const SAVE = {
  jpeg: { quality: 90 },
  png: {},
  webp: { quality: 90 },
  avif: { quality: 70 },
} as const

/**
 * ADR-0023 P9: saves the picture again before Payload stores it. That drops everything hidden in
 * the file, such as where a photo was taken, because sharp keeps only the picture itself.
 */
export const cleanImage = async (data: Buffer): Promise<Buffer> => {
  const picture = sharp(data, { animated: true }).rotate() // Turns sideways phone photos upright.
  const { format: found, compression } = await picture.metadata()
  const format = found === 'heif' && compression === 'av1' ? 'avif' : found
  if (!format || !(format in SAVE)) throw new Error(`Unexpected format: ${format}`)
  const known = format as keyof typeof SAVE
  return picture.toFormat(known, SAVE[known]).toBuffer()
}

export const cleanUploadedImage: CollectionBeforeOperationHook = async ({ args, req }) => {
  if (!req.file) return args
  try {
    const data = await cleanImage(req.file.data)
    req.file = { ...req.file, data, size: data.length }
  } catch {
    throw new APIError("This file couldn't be read. Use a PNG, JPEG, WebP or AVIF picture.", 400)
  }
  return args
}
