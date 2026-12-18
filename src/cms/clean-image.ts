import path from 'node:path'

import { APIError, type CollectionBeforeOperationHook } from 'payload'
import sharp from 'sharp'

import { isStaff } from './access'
import { hashedName } from './picture-name'

const MAX_MEGAPIXELS = 50 // More than almost any camera. Counts every frame of an animation.

/** High enough that nobody sees a difference. PNG loses nothing. */
const SAVE = {
  jpeg: { quality: 90 },
  png: {},
  // Less effort than usual: the largest pictures took up to 40 seconds, and now take about 6.
  webp: { quality: 90, effort: 2 },
  avif: { quality: 70, effort: 1 },
} as const

const ENDINGS = { jpeg: /\.jpe?g$/i, png: /\.png$/i, webp: /\.webp$/i, avif: /\.avif$/i }

const refuse = (message: string) => new APIError(message, 400)

/**
 * ADR-0023 P9: saves the picture again before Payload stores it. That drops everything hidden in
 * the file, such as where a photo was taken, because sharp keeps only the picture itself.
 * The name gets the ending that matches the picture, so `page.html` can't be stored.
 */
const cleanImage = async (data: Buffer, name: string) => {
  // Reads only the dimensions. A tiny file can hold a picture that needs gigabytes to open.
  const { compression, format: found, height, width } = await sharp(data, {
    animated: true,
    limitInputPixels: false,
  }).metadata()
  const format = found === 'heif' && compression === 'av1' ? 'avif' : found
  if (!format || !(format in SAVE)) throw new Error(`Unexpected format: ${format}`)
  if (width * height > MAX_MEGAPIXELS * 1_000_000) {
    throw refuse(`This picture is too large. Use one under ${MAX_MEGAPIXELS} megapixels.`)
  }

  const known = format as keyof typeof SAVE
  const cleaned = await sharp(data, { animated: true })
    .rotate() // Turns sideways phone photos upright.
    .toFormat(known, SAVE[known])
    .toBuffer()
  const ending = known === 'jpeg' ? 'jpg' : known
  return {
    data: cleaned,
    size: cleaned.length,
    mimetype: `image/${known}`,
    name: hashedName(ENDINGS[known].test(name) ? name : `${path.parse(name).name || 'image'}.${ending}`, cleaned),
  }
}

/**
 * Runs before Payload does anything with the file. When a picture is replaced, Payload deletes the
 * old one before its own checks, so anything wrong with the request must be found here.
 */
/** Set in `context` by server code (never by a visitor) that re-sends a file it read from the picture folder. */
export const STORED_FILE = 'storedFile'

export const cleanUploadedImage: CollectionBeforeOperationHook = async (hook) => {
  const { args, context, operation, overrideAccess, req } = hook
  if (!req.file || (operation !== 'create' && operation !== 'update')) return args
  // #203: `npm run pictures:sizes` sends back a stored file, cleaned and named when it was uploaded.
  if (overrideAccess && context?.[STORED_FILE]) return args
  if (!overrideAccess && !isStaff({ req })) return args // Payload refuses it next.

  const { alt } = (args as { data: { alt?: unknown } }).data
  if (alt !== undefined && !hasText(alt)) throw refuse('Describe the picture in the alt text.')
  try {
    req.file = { ...req.file, ...(await cleanImage(req.file.data, req.file.name)) }
  } catch (error) {
    if (error instanceof APIError) throw error
    throw refuse("This file couldn't be read. Use a PNG, JPEG, WebP or AVIF picture.")
  }
  return args
}

export const hasText = (value: unknown) => typeof value === 'string' && value.trim() !== ''
