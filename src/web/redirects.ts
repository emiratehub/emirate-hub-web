import { stat } from 'node:fs/promises'
import path from 'node:path'

import { copyDirFrom, readCopy } from './copy'

export type Redirect = { from: string; to: string; permanent: boolean }

let held: { file: string; changed: number; byFrom: Map<string, Redirect> } | null = null

/**
 * REQ-080: the redirects list from the saved copy, held in memory and read again when the file changes.
 * Works with the database down. No file means no redirects.
 */
export const redirectFor = async (address: string): Promise<Redirect | null> => {
  const file = path.join(copyDirFrom(), 'redirects.json')
  const changed = await stat(file).then((s) => s.mtimeMs, () => -1)
  if (changed < 0) return null
  if (held?.file !== file || held.changed !== changed) {
    const list = await readCopy<Redirect[]>('redirects', path.dirname(file)).catch(() => [])
    held = { file, changed, byFrom: new Map(list.map((redirect) => [redirect.from, redirect])) }
  }
  const clean = address.length > 1 ? address.replace(/\/+$/, '') : address
  return held.byFrom.get(clean) ?? null
}
