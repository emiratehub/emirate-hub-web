/**
 * `npm run import:fields [-- --from FOLDER]` (ADR-0025). Rewrites `docs/import-fields.md` from the
 * field map. With `--from`, also records the field names in a saved copy for the tests. Only
 * names are recorded, never content.
 */
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { parseArgs } from 'node:util'

import { fieldPaths } from '../../src/import/fields'
import { fieldsDoc } from '../../src/import/fields-doc'
import type { SanityDoc } from '../../src/import/snapshot'

const main = async () => {
  const { values } = parseArgs({ options: { from: { type: 'string' } } })
  await writeFile('docs/import-fields.md', fieldsDoc())
  if (!values.from) return
  const docs = JSON.parse(await readFile(path.join(values.from, 'documents.json'), 'utf8')) as SanityDoc[]
  const names: Record<string, string[]> = {}
  for (const doc of docs) names[doc._type] = [...new Set([...(names[doc._type] ?? []), ...fieldPaths(doc)])].sort()
  const sorted = Object.fromEntries(Object.entries(names).sort(([a], [b]) => a.localeCompare(b)))
  await writeFile('tests/fixtures/sanity-fields.json', `${JSON.stringify(sorted, null, 2)}\n`)
}

main().catch((error: Error) => {
  console.error(error.message)
  process.exit(1)
})
