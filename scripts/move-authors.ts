/**
 * `npm run move:authors -- --database NAME` (REQ-082). Turns the author names typed into posts before
 * the Authors list into authors, and links each post. `--database` must match DATABASE_URL.
 * Running it again changes nothing.
 */
import { parseArgs } from 'node:util'

import { loadEnvConfig } from '@next/env'
import { getPayload } from 'payload'

import { moveAuthors } from '../src/cms/move-authors'
import { databaseNameIn } from '../src/import/run'

const main = async () => {
  const { values } = parseArgs({ options: { database: { type: 'string' } } })
  if (!values.database) throw new Error('Say which database to change: --database NAME')
  loadEnvConfig(process.cwd(), true)
  const named = databaseNameIn(process.env.DATABASE_URL ?? '')
  if (named !== values.database) {
    throw new Error(`DATABASE_URL names the database "${named}", not "${values.database}". Nothing was changed.`)
  }
  const { default: config } = await import('../payload.config')
  const payload = await getPayload({ config })
  const { created, linked } = await moveAuthors(payload)
  console.log(`Made ${created.length} authors${created.length ? ` (${created.join(', ')})` : ''} and linked ${linked} posts.`)
}

main().then(
  () => process.exit(0),
  (error: Error) => {
    console.error(error.message)
    process.exit(1)
  },
)
