import { randomUUID } from 'node:crypto'

import { getPayload, handleEndpoints } from 'payload'

import { cmsConfig } from '../../../src/cms/config'

const SITE = 'http://localhost:3000'
const SERVER = process.env.TEST_DATABASE_SERVER ?? 'mongodb://127.0.0.1:27018'

/** Starts Payload on its own new database. `stop` deletes that database. */
export const startCms = async () => {
  const name = `test-${randomUUID()}`
  const databaseUrl = `${SERVER}/${name}?replicaSet=rs0&directConnection=true`
  const config = cmsConfig({ databaseUrl, secret: randomUUID(), siteUrl: SITE })
  const payload = await getPayload({ config, key: name })

  return {
    payload,
    /** Calls Payload's API the way a browser would, so access rules apply. */
    request: (path: string, init?: RequestInit) =>
      handleEndpoints({ config, request: new Request(SITE + path, init) }),
    stop: async () => {
      await payload.db.connection.dropDatabase()
      await payload.destroy()
    },
  }
}

export type Cms = Awaited<ReturnType<typeof startCms>>
