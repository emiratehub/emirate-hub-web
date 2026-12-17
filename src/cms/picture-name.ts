import { createHash } from 'node:crypto'
import path from 'node:path'

/**
 * REQ-071: a picture's file name ends with the first 8 characters of its contents' SHA-256, so a
 * replaced picture always gets a new address and browsers may keep each one for a year.
 * Only letters, digits, `-` and `_` are kept from the original name.
 */
/** The start every stored name of this picture has, before its fingerprint: `name-`. */
export const nameStart = (original: string) =>
  `${path.parse(path.basename(original)).name.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'image'}-`

export const hashedName = (original: string, data: Buffer) => {
  const { ext } = path.parse(path.basename(original))
  const base = nameStart(original).slice(0, -1)
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 8)
  return `${base}-${hash}${ext.toLowerCase()}`
}
