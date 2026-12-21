import { execFile } from 'node:child_process'
import { cp, mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)

/** ADR-0030 Q102: the date and a count, such as v2026.12.22-1. */
export const VERSION = /^v\d{4}\.\d{2}\.\d{2}-\d+$/

/** Kept on the server, never in the package: settings, the saved copy, pictures, test files and import data. */
const LEFT_OUT = ['.env', '.env.local', '.env.production', 'content-copy', 'media', 'tests', 'import-data', '.e2e']

type Options = { root: string; version: string; commit: string; now: Date; outDir?: string }

/**
 * REQ-060 (#220, ADR-0030): one release file, built once on GitHub and shipped as is. It holds Next's standalone
 * server, the static and public files and `release.json`. Returns the path of `release-<version>.tar.gz`.
 */
export const packRelease = async ({ root, version, commit, now, outDir = root }: Options) => {
  if (!VERSION.test(version)) throw new Error(`The version "${version}" isn't like v2026.12.22-1.`)
  const standalone = path.join(root, '.next/standalone')
  if (!(await stat(path.join(standalone, 'server.js')).then(() => true, () => false)))
    throw new Error('There is no .next/standalone/server.js. Build with output: "standalone" first.')
  const work = await mkdtemp(path.join(tmpdir(), 'release-'))
  try {
    await cp(standalone, work, { recursive: true, verbatimSymlinks: true })
    for (const name of LEFT_OUT) await rm(path.join(work, name), { recursive: true, force: true })
    await mkdir(path.join(work, '.next'), { recursive: true })
    await cp(path.join(root, '.next/static'), path.join(work, '.next/static'), { recursive: true })
    if (await stat(path.join(root, 'public')).then(() => true, () => false)) await cp(path.join(root, 'public'), path.join(work, 'public'), { recursive: true })
    await writeFile(path.join(work, 'release.json'), JSON.stringify({ version, commit, builtAt: now.toISOString() }))
    const out = path.join(outDir, `release-${version}.tar.gz`)
    await run('tar', ['-czf', out, '-C', work, '.'])
    return out
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}
