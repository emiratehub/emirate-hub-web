import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, expect, it } from 'vitest'

import { packRelease } from '../../../src/release/pack'

const made: string[] = []
afterEach(async () => Promise.all(made.splice(0).map((dir) => rm(dir, { recursive: true, force: true }))))

const file = async (root: string, name: string, text = 'x') => {
  await mkdir(path.dirname(path.join(root, name)), { recursive: true })
  await writeFile(path.join(root, name), text)
}

/** A built project, as `next build` with `output: 'standalone'` leaves it. */
const built = async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'built-'))
  made.push(root)
  for (const name of ['server.js', 'package.json', 'node_modules/next/index.js', 'assets/flags/ae.png', '.next/server/app/index.html',
    'content-copy/home.json', 'tests/fixtures/a.json', 'media/a.jpg', '.env', '.env.local', 'import-data/a.json'])
    await file(path.join(root, '.next/standalone'), name)
  await file(root, '.next/static/chunks/a.js')
  await file(root, 'public/robots-extra.txt')
  return root
}

const listOf = (tarFile: string) =>
  execFileSync('tar', ['-tzf', tarFile], { encoding: 'utf8' }).split('\n').filter(Boolean).map((n) => n.replace(/^\.\//, '')).filter(Boolean)

it('REQ-060 (#220): the package holds the server, static and public files and release.json', async () => {
  const root = await built()
  const out = await packRelease({ root, version: 'v2026.12.22-1', commit: 'abc1234', now: new Date('2026-12-22T08:00:00Z') })
  expect(path.basename(out)).toBe('release-v2026.12.22-1.tar.gz')
  const names = listOf(out)
  for (const name of ['server.js', 'package.json', 'node_modules/next/index.js', 'assets/flags/ae.png', '.next/server/app/index.html', '.next/static/chunks/a.js', 'public/robots-extra.txt', 'release.json'])
    expect(names).toContain(name)
  const unpacked = await mkdtemp(path.join(tmpdir(), 'unpacked-'))
  made.push(unpacked)
  execFileSync('tar', ['-xzf', out, '-C', unpacked])
  expect(JSON.parse(await readFile(path.join(unpacked, 'release.json'), 'utf8'))).toEqual({ version: 'v2026.12.22-1', commit: 'abc1234', builtAt: '2026-12-22T08:00:00.000Z' })
})

it('REQ-060 (#220): the package has no settings, saved copy, pictures, test files or import data', async () => {
  const root = await built()
  const names = listOf(await packRelease({ root, version: 'v2026.12.22-2', commit: 'abc1234', now: new Date() }))
  expect(names.filter((n) => /^(\.env|content-copy|media|tests|import-data)(\/|$|\.)/.test(n))).toEqual([])
})

it('REQ-060 (#220): a project that was not built standalone is refused', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'not-built-'))
  made.push(root)
  await expect(packRelease({ root, version: 'v2026.12.22-3', commit: 'abc1234', now: new Date() })).rejects.toThrow(/standalone/)
})

it('REQ-060 (#220): a version that is not vYYYY.MM.DD-N is refused', async () => {
  const root = await built()
  await expect(packRelease({ root, version: '1.0; rm -rf /', commit: 'abc1234', now: new Date() })).rejects.toThrow(/version/i)
})
