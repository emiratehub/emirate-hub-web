import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'

import { mediaDirFrom } from '../../../../src/cms/media-dir'
import { PictureStorageDown, pictureStorageFrom, readFromS3 } from '../../../../src/cms/picture-storage'
import { copyDirFrom, readCopy } from '../../../../src/web/copy'

const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
}

const nothing = (status = 404) => new Response(null, { status, headers: { 'cache-control': 'no-store' } })

/** The picture files published content uses, from the saved copy (REQ-068). */
const published = async () => {
  try {
    return new Set(await readCopy<string[]>('pictures', copyDirFrom()))
  } catch {
    return new Set<string>()
  }
}

/**
 * REQ-069, REQ-071: serves a picture as a plain file, without asking the database, so pictures load when
 * Payload is down. Only pictures that published content uses are served; their names change when they
 * change, so browsers may keep them a year.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const type = TYPES[path.extname(file).toLowerCase()]
  if (!type || file !== path.basename(file) || !(await published()).has(file)) return nothing()
  try {
    const data = await readPicture(file)
    if (!data) return nothing()
    return new Response(new Uint8Array(data), {
      headers: { 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable' },
    })
  } catch (error) {
    // S3 not answering is not "no such picture": 503, so nothing keeps the answer (#225).
    return nothing(error instanceof PictureStorageDown ? 503 : 404)
  }
}

/** REQ-069 (#225, Q98): from S3 when S3_BUCKET is set, by file name only, else from the disk. Null when there is none. */
const readPicture = async (file: string): Promise<Uint8Array | null> => {
  const storage = pictureStorageFrom()
  if (storage) return readFromS3(storage, file)
  const where = path.join(mediaDirFrom(), file)
  if (!(await stat(where).then((s) => s.isFile(), () => false))) return null
  return readFile(where)
}
