import { randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { Payload } from 'payload'

import { type PartName, parts } from './parts'
import { NoCopyError } from './source'

/** P1: where the saved copy lives, outside git. */
export const copyDirFrom = (env: Record<string, string | undefined> = process.env) =>
  path.resolve(/* turbopackIgnore: true */ process.cwd(), env.CONTENT_COPY_DIR || 'content-copy')

/** The picture files that the given content uses, with their sizes. Only these are served without Payload (REQ-069). */
const picturesIn = (value: unknown, found = new Set<string>()): Set<string> => {
  if (Array.isArray(value)) value.forEach((v) => picturesIn(v, found))
  else if (value && typeof value === 'object') {
    const item = value as Record<string, unknown>
    if (typeof item.filename === 'string' && typeof item.mimeType === 'string') {
      found.add(item.filename)
      for (const size of Object.values((item.sizes as Record<string, { filename?: unknown }> | undefined) ?? {})) {
        if (typeof size?.filename === 'string') found.add(size.filename)
      }
    }
    Object.values(item).forEach((v) => picturesIn(v, found))
  }
  return found
}

/** Writes one file whole, or not at all: a reader sees the old file or the new one, never half of one. */
const writeWhole = async (file: string, text: string) => {
  const temporary = `${file}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, text)
    await rename(temporary, file)
  } catch (error) {
    await rm(temporary, { force: true })
    throw error
  }
}

/**
 * REQ-068: saves the published content, as a visitor reads it, one file per part, plus `pictures.json`.
 * Everything is read before anything is written, so a failed read changes nothing.
 */
/**
 * #163: half-written files left by a crash. One younger than a minute may be another process (an import)
 * writing right now, so it stays.
 */
const removeStaleTemporaries = async (dir: string) => {
  const cutoff = Date.now() - 60_000
  for (const name of (await readdir(dir)).filter((n) => n.endsWith('.tmp'))) {
    const file = path.join(dir, name)
    const { mtimeMs } = await stat(file).catch(() => ({ mtimeMs: Date.now() }))
    if (mtimeMs < cutoff) await rm(file, { force: true })
  }
}

/** Whether every file of the saved copy is there. */
export const hasCopy = async (dir = copyDirFrom()) => {
  const files = [...Object.keys(parts), 'pictures'].map((name) => path.join(dir, `${name}.json`))
  return (await Promise.all(files.map((file) => stat(file).then(() => true, () => false)))).every(Boolean)
}

/**
 * #157: a failed copy write is remembered in the server's memory (the proxy runs in the same process) and,
 * when the disk allows, in a marker file that outlasts a restart. The next good write clears both.
 */
const FAILED_FILE = '.copy-failed'
const failedDirs: Set<string> = ((globalThis as { [key: symbol]: Set<string> | undefined })[Symbol.for('emirate-hub.copy-failed')] ??= new Set())

export const markCopyFailed = async (dir = copyDirFrom()) => {
  failedDirs.add(path.resolve(dir))
  await writeFile(path.join(dir, FAILED_FILE), new Date().toISOString()).catch(() => {})
}
export const clearCopyFailed = async (dir = copyDirFrom()) => {
  failedDirs.delete(path.resolve(dir))
  await rm(path.join(dir, FAILED_FILE), { force: true })
}
export const copyFailed = async (dir = copyDirFrom()) =>
  failedDirs.has(path.resolve(dir)) || (await stat(path.join(dir, FAILED_FILE)).then(() => true, () => false))

export const writeCopy = async (payload: Payload, dir = copyDirFrom()) => {
  const names = Object.keys(parts) as PartName[]
  const read = await Promise.all(names.map(async (name) => [name, await parts[name](payload, {})] as const))
  const pictures = [...picturesIn(read.map(([, data]) => data))].sort()
  await mkdir(dir, { recursive: true })
  await removeStaleTemporaries(dir)
  for (const [name, data] of [...read, ['pictures', pictures] as const]) {
    await writeWhole(path.join(dir, `${name}.json`), JSON.stringify(data))
  }
}

/** One part of the saved copy. Throws `NoCopyError` when there is none. */
export const readCopy = async <T>(name: string, dir = copyDirFrom()): Promise<T> => {
  let text: string
  try {
    text = await readFile(path.join(dir, `${name}.json`), 'utf8')
  } catch {
    throw new NoCopyError(name)
  }
  return JSON.parse(text) as T
}
