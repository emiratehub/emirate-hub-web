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

  /** Calls Payload's API the way a browser would, so access rules apply. */
  const request = (path: string, init?: RequestInit) =>
    handleEndpoints({ config, request: new Request(SITE + path, init) })

  const call = async (method: string, path: string, body?: unknown, token?: string) => {
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    if (token) headers.authorization = `JWT ${token}`
    const res = await request(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined })
    return { status: res.status, body: await res.json() }
  }

  return {
    payload,
    request,
    /** One call by a stranger. */
    call: (method: string, path: string, body?: unknown) => call(method, path, body),
    /** Signs in, and returns a function that makes calls as that person. */
    as: async (email: string, password: string) => {
      const { body } = await call('POST', '/users/login', { email, password })
      if (!body.token) throw new Error(`Could not sign in as ${email}`)
      return (method: string, path: string, data?: unknown) => call(method, path, data, body.token)
    },
    stop: async () => {
      await payload.db.connection.dropDatabase()
      await payload.destroy()
    },
  }
}

export type Cms = Awaited<ReturnType<typeof startCms>>
