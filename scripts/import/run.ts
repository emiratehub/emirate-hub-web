/**
 * `npm run import -- --from FOLDER --database NAME [--write]` (ADR-0025). Puts a saved copy of
 * Sanity into Payload. Without `--write`, only says what it would do. `--database` must match the
 * database in DATABASE_URL, so the copy can't go into the wrong one by mistake.
 */
import { parseArgs } from 'node:util'

import { loadEnvConfig } from '@next/env'
import { getPayload } from 'payload'

import { buildItems } from '../../src/import/build'
import { databaseNameIn, type Report, runImport } from '../../src/import/run'

const list = (title: string, sources: string[]) => (sources.length ? [`${title}: ${sources.join(', ')}`] : [])

const describe = (report: Report) => {
  return [
    report.written ? 'Imported.' : 'Nothing was written. This is what --write would do.',
    `${report.written ? 'Created' : 'Would have created'} ${report.created.length}, updated ${report.updated.length}, ` +
      `left ${report.unchanged.length} unchanged.`,
    ...list('Created', report.created),
    ...list('Updated', report.updated),
    ...report.clashes.map(({ source, reason }) => `Left alone, ${source}: ${reason}`),
    ...report.notes.map((note) => `Note, ${note}`),
    ...list('No longer in Sanity (nothing was deleted)', report.removed),
    ...(report.failed
      ? [`Stopped at ${report.failed.source}: ${report.failed.error}`, 'Fix it and run again. What was saved stays.']
      : []),
  ].join('\n')
}

const main = async () => {
  const { values } = parseArgs({
    options: { from: { type: 'string' }, database: { type: 'string' }, write: { type: 'boolean', default: false } },
  })
  if (!values.from || !values.database) {
    throw new Error('Say where the copy is and which database to fill: --from FOLDER --database NAME')
  }
  loadEnvConfig(process.cwd(), true)
  // Checked before connecting, because connecting can itself write to the database.
  const named = databaseNameIn(process.env.DATABASE_URL ?? '')
  if (named !== values.database) {
    throw new Error(`DATABASE_URL names the database "${named}", not "${values.database}". Nothing was written.`)
  }
  const { default: config } = await import('../../payload.config')
  const payload = await getPayload({ config })
  const report = await runImport(payload, { from: values.from, database: values.database, write: values.write, build: buildItems })
  console.log(describe(report))
  return report.failed || report.clashes.length ? 1 : 0
}

main().then(
  (code) => process.exit(code),
  (error: Error) => {
    console.error(error.message)
    process.exit(1)
  },
)
