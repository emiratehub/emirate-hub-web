import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { expect, it } from 'vitest'

// The website's own code. `src/import` and `scripts/import` read Sanity on purpose, for the copy at launch (ADR-0025).
const WEBSITE = ['app', 'components', 'lib', 'types', 'src/web', 'src/cms']
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx|json|css)$/.test(name) ? [path] : []
  })
const code = WEBSITE.flatMap(files).map((path) => ({ path, text: readFileSync(path, 'utf8') }))

it('REQ-015: the Sanity code and the copies of page content kept in code are gone', () => {
  for (const gone of ['lib/sanity', 'data', 'lib/services.ts']) expect(existsSync(gone), gone).toBe(false)
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  expect(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter((name) => name.includes('sanity'))).toEqual([])
  expect(readFileSync('next.config.ts', 'utf8')).not.toContain('cdn.sanity.io')
})

it('REQ-015: no website file imports Sanity or built-in content', () => {
  const bad = code.filter(({ text }) => /from ["'](@\/lib\/sanity|@\/data\/|@sanity\/|.*\/lib\/sanity|.*\/data\/)/.test(text))
  expect(bad.map(({ path }) => path)).toEqual([])
})

it('REQ-015: known page text lives only in Payload, not in code', () => {
  // The home banner and a service summary, as the import put them into Payload.
  const texts = ["The UAE's best-value business licenses", 'Mainland or free zone, we get you licensed', 'We help businesses open corporate bank accounts']
  for (const words of texts) expect(code.filter(({ text }) => text.includes(words)).map(({ path }) => path), words).toEqual([])
})

it('REQ-015: every picture the code points to in public/images exists, so nothing falls back to a missing file', () => {
  const missing = code.flatMap(({ path, text }) =>
    [...text.matchAll(/["'`](\/images\/[^"'`]+)["'`]/g)]
      .map((m) => m[1])
      .filter((src) => src.includes('${') || !existsSync(join('public', src)))
      .map((src) => `${path}: ${src}`),
  )
  expect(missing).toEqual([])
})
