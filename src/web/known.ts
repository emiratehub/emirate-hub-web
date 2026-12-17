import { stat } from 'node:fs/promises'
import path from 'node:path'

import { copyDirFrom, copyFailed, readCopy } from './copy'

/** The website sections whose pages are one item each, by the copy file that lists their items. */
const SECTIONS = { services: 'services', blog: 'posts' } as const

/** The shape every web name has: lowercase letters and numbers in groups joined by single hyphens, at most 60 long. */
export const isWebName = (value: string) => value.length <= 60 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)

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
 * C2 (ADR-0029 Q51): whether an address names a service or post that isn't on the website. Right after a
 * publish, the copy can lag the pages for a moment: a new item answers 404 until the copy is written. With no copy, it can't
 * tell, so it says no and the page decides.
 */
export const isUnknownItem = async (address: string): Promise<boolean> => {
  const [, section, name, ...rest] = address.split('/')
  if (!(section in SECTIONS) || !name || rest.some(Boolean)) return false
  // #157: no web name has this shape. Web names are plain letters, so nothing needs decoding.
  if (!isWebName(name)) return true
  // #157: after a failed copy write, the lists may be missing new items, so the page decides.
  if (await copyFailed()) return false
  const names = await namesIn(SECTIONS[section as keyof typeof SECTIONS])
  return names !== null && !names.has(name)
}
