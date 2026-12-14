/**
 * `npm run check:traceability` (ADR-0017). Exits 1 if the requirements, the
 * traceability table and the tests disagree.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { checkTraceability } from '../src/traceability/check'

const root = path.resolve(import.meta.dirname, '..')
const read = (p: string) => readFileSync(path.join(root, p), 'utf8')
const testDirs = ['tests/int', 'tests/e2e'].filter((dir) => existsSync(path.join(root, dir)))
const testFiles = Object.fromEntries(
  testDirs.flatMap((dir) =>
    // A test in a subfolder is named with its folder, for example `cms/accounts.spec.ts`.
    readdirSync(path.join(root, dir), { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.spec.ts'))
      .map((f) => [f, read(path.join(dir, f))]),
  ),
)

const problems = checkTraceability({
  requirements: read('docs/requirements.md'),
  traceability: read('docs/traceability.md'),
  testFiles,
})

if (problems.length) {
  for (const p of problems) console.error(`::error::${p}`)
  console.error(`\n${problems.length} traceability problem(s). See docs/traceability.md.`)
  process.exit(1)
}
console.log('Traceability: requirements, table and tests agree.')
