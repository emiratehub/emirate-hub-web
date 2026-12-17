/**
 * `npm run legal-drafts -- --database NAME` (REQ-083). Saves the starter Privacy Policy and Terms from
 * docs/legal as unpublished drafts. `--database` must match DATABASE_URL. Never publishes.
 */
import { parseArgs } from 'node:util'

import { loadEnvConfig } from '@next/env'
import { getPayload } from 'payload'

import { loadLegalDrafts } from '../src/cms/legal-drafts'
import { databaseNameIn } from '../src/import/run'

const main = async () => {
  const { values } = parseArgs({ options: { database: { type: 'string' } } })
  if (!values.database) throw new Error('Say which database to fill: --database NAME')
  loadEnvConfig(process.cwd(), true)
  const named = databaseNameIn(process.env.DATABASE_URL ?? '')
  if (named !== values.database) {
    throw new Error(`DATABASE_URL names the database "${named}", not "${values.database}". Nothing was saved.`)
  }
  const { default: config } = await import('../payload.config')
  const payload = await getPayload({ config })
  const saved = await loadLegalDrafts(payload)
  console.log(`Saved as drafts, not published: ${saved.join(', ')}. Each needs checking by someone qualified (N6).`)
}

main().then(
  () => process.exit(0),
  (error: Error) => {
    console.error(error.message)
    process.exit(1)
  },
)
