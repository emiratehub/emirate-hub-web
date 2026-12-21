import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { copyFailed, hasCopy } from '../web/copy'

export type CopyCheck = { ok: true } | { ok: false; reason: string }

const read = async (dir: string, name: string): Promise<unknown> => JSON.parse(await readFile(path.join(dir, `${name}.json`), 'utf8'))

/**
 * REQ-060 (#220, ADR-0030 Q96): the release is built from the live site's saved copy of published content, so
 * the database stays private. A copy that is missing a part, has no home page or services, or that the site
 * marked as failed (it may be older than the database) is refused. Its age isn't checked: the copy is only
 * rewritten when someone publishes.
 */
export const checkCopy = async (dir: string): Promise<CopyCheck> => {
  if (!(await hasCopy(dir))) return { ok: false, reason: `The saved copy in ${dir} is missing, or a part of it is missing.` }
  if (await copyFailed(dir)) return { ok: false, reason: 'The site marked its saved copy as failed, so it may be older than the database. Publish once in the admin, then try again.' }
  let home: unknown
  let services: unknown
  try {
    home = await read(dir, 'home')
  } catch {
    return { ok: false, reason: 'The home page in the saved copy cannot be read.' }
  }
  try {
    services = await read(dir, 'services')
  } catch {
    return { ok: false, reason: 'The services in the saved copy cannot be read.' }
  }
  if (!home || typeof home !== 'object') return { ok: false, reason: 'The saved copy has no home page.' }
  if (!Array.isArray(services) || services.length === 0) return { ok: false, reason: 'The saved copy has no services.' }
  return { ok: true }
}
