/**
 * `npm run import:check -- --from FOLDER --database NAME` (ADR-0025). After an import, lists any
 * Sanity text that isn't in Payload. Only reads.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { parseArgs } from 'node:util'

import { loadEnvConfig } from '@next/env'
import { type CollectionSlug, getPayload } from 'payload'

import { missingTexts } from '../../src/import/compare'
import { checkDatabase, databaseNameIn } from '../../src/import/run'
import type { SanityDoc } from '../../src/import/snapshot'

const main = async () => {
  const { values } = parseArgs({ options: { from: { type: 'string' }, database: { type: 'string' } } })
  if (!values.from || !values.database) throw new Error('Use --from FOLDER --database NAME')
  loadEnvConfig(process.cwd(), true)
  // Checked before connecting, because connecting can itself write to the database.
  const named = databaseNameIn(process.env.DATABASE_URL ?? '')
  if (named !== values.database) throw new Error(`DATABASE_URL names the database "${named}", not "${values.database}".`)
  const { default: config } = await import('../../payload.config')
  const payload = await getPayload({ config })
  checkDatabase(payload, values.database)
  const docs = JSON.parse(await readFile(path.join(values.from, 'documents.json'), 'utf8')) as SanityDoc[]
  const content: unknown[] = []
  for (const { slug } of payload.config.collections) {
    if (slug === 'users' || slug === 'action-log' || slug === 'import-records' || slug.startsWith('payload-')) continue
    content.push((await payload.db.find({ collection: slug as CollectionSlug, limit: 0, pagination: false })).docs)
    content.push(await payload.db.queryDrafts({ collection: slug as CollectionSlug, limit: 0, pagination: false }).catch(() => []))
  }
  for (const { slug } of payload.config.globals) content.push(await payload.db.findGlobal({ slug }))
  const missing = missingTexts(docs, content)
  console.log(missing.length ? `Not found in Payload:\n${missing.join('\n')}` : 'Every copied Sanity text is in Payload.')
  return missing.length ? 1 : 0
}

main().then(
  (code) => process.exit(code),
  (error: Error) => {
    console.error(error.message)
    process.exit(1)
  },
)
