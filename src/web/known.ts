import { stat } from 'node:fs/promises'
import path from 'node:path'

import { copyDirFrom, readCopy } from './copy'

/** The website sections whose pages are one item each, by the copy file that lists their items. */
const SECTIONS = { services: 'services', blog: 'posts' } as const

const held = new Map<string, { changed: number; names: Set<string> }>()

/** The web names in one copy file, held in memory and read again when the file changes. Null when there's no file. */
const namesIn = async (part: string): Promise<Set<string> | null> => {
  const file = path.join(copyDirFrom(), `${part}.json`)
  const changed = await stat(file).then((s) => s.mtimeMs, () => -1)
  if (changed < 0) return null
  const known = held.get(file)
  if (known?.changed === changed) return known.names
  const list = await readCopy<{ webName?: unknown }[]>(part, path.dirname(file)).catch(() => null)
  if (!Array.isArray(list)) return null
  const names = new Set(list.map((item) => item.webName).filter((name): name is string => typeof name === 'string'))
  held.set(file, { changed, names })
  return names
}

/**
 * C2 (ADR-0029): whether an address names a service or post that isn't on the website. Publishing writes the
 * saved copy before the kept pages are cleared, so the copy is never older than them. With no copy, it can't
 * tell, so it says no and the page decides.
 */
export const isUnknownItem = async (address: string): Promise<boolean> => {
  const [, section, name, ...rest] = address.split('/')
  if (!(section in SECTIONS) || !name || rest.some(Boolean)) return false
  const names = await namesIn(SECTIONS[section as keyof typeof SECTIONS])
  return names !== null && !names.has(decodeURIComponent(name))
}
