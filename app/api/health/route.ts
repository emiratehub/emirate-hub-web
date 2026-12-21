import config from '@payload-config'
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'

import { pictureStorageFrom, picturesUp } from '@/src/cms/picture-storage'
import { copyDirFrom } from '@/src/web/copy'
import { errorsSince, healthOf } from '@/src/web/health'

/** REQ-063 (#223, ADR-0030 P11): for the deploy's health check and the uptime alert. Never cached. */
export const dynamic = 'force-dynamic'

const version = readFile(path.join(/* turbopackIgnore: true */ process.cwd(), 'release.json'), 'utf8').then(
  (text) => String((JSON.parse(text) as { version?: unknown }).version ?? 'dev'),
  () => 'dev',
)

const pingDb = async () => {
  const payload = await getPayload({ config })
  const db = (payload.db as unknown as { connection?: { db?: { command: (c: object) => Promise<{ ok?: number }> } } }).connection?.db
  return (await db?.command({ ping: 1 }))?.ok === 1
}

/** Minutes since the saved copy was last written; null when there is none. */
const copyAgeMinutes = async () => {
  const dir = copyDirFrom()
  const names = (await readdir(dir)).filter((name) => name.endsWith('.json'))
  if (!names.length) return null
  const newest = Math.max(...(await Promise.all(names.map(async (name) => (await stat(path.join(dir, name))).mtimeMs))))
  return Math.floor((Date.now() - newest) / 60_000)
}

export async function GET() {
  const { status, body } = await healthOf({
    pingDb,
    // #225 (Q98): S3 answering, or 'disk' when pictures are on the disk.
    pictures: () => picturesUp(pictureStorageFrom()),
    copyAgeMinutes,
    errors15m: () => errorsSince(15 * 60_000),
    version: await version,
  })
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}
