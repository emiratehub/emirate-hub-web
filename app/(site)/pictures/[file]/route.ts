import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'

import { mediaDirFrom } from '../../../../src/cms/media-dir'
import { copyDirFrom, readCopy } from '../../../../src/web/copy'

const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
}

const nothing = () => new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } })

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
  const where = path.join(mediaDirFrom(), file)
  try {
    if (!(await stat(where)).isFile()) return nothing()
    return new Response(new Uint8Array(await readFile(where)), {
      headers: { 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable' },
    })
  } catch {
    return nothing()
  }
}
