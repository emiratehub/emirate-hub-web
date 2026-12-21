import { beforeEach, expect, it } from 'vitest'

import { onRequestError } from '../../../instrumentation'
import { ERROR_LIMIT, errorsSince, forgetErrors, healthOf, recordServerError } from '../../../src/web/health'

const MIN = 60_000
const up = { pingDb: async () => true, pictures: async () => 'up' as const, copyAgeMinutes: async () => 12, errors15m: () => 0, version: 'v2026.12.22-1' }

beforeEach(() => forgetErrors())

it('REQ-063 (#223): health is 200 with the database up and few errors', async () => {
  expect(await healthOf(up)).toEqual({
    status: 200,
    body: { ok: true, database: 'up', pictures: 'up', copyAgeMinutes: 12, errors15m: 0, version: 'v2026.12.22-1' },
  })
})

it("REQ-063 (#223): health is 503 when the database doesn't answer in 3 s, or says no", async () => {
  const slow = await healthOf({ ...up, pingDb: () => new Promise<boolean>((done) => setTimeout(() => done(true), 200)) }, { timeoutMs: 50 })
  expect(slow).toMatchObject({ status: 503, body: { ok: false, database: 'down' } })
  expect(await healthOf({ ...up, pingDb: async () => { throw new Error('connect ECONNREFUSED 10.0.0.5:27017') } })).toMatchObject({ status: 503, body: { database: 'down' } })
})

it('REQ-063 (#223, Q98): health is 503 when picture storage is down', async () => {
  expect(await healthOf({ ...up, pictures: async () => 'down' as const })).toMatchObject({ status: 503, body: { ok: false, pictures: 'down' } })
})

it(`REQ-063 (#223): health is 503 after more than ${ERROR_LIMIT} server errors in 15 minutes, and 200 again once they age out`, async () => {
  const start = Date.now()
  for (let i = 0; i <= ERROR_LIMIT; i += 1) recordServerError(start)
  expect(errorsSince(15 * MIN, start + MIN)).toBe(ERROR_LIMIT + 1)
  expect(await healthOf({ ...up, errors15m: () => errorsSince(15 * MIN, start + MIN) })).toMatchObject({ status: 503, body: { errors15m: ERROR_LIMIT + 1 } })
  expect(errorsSince(15 * MIN, start + 16 * MIN)).toBe(0)
  expect((await healthOf({ ...up, errors15m: () => errorsSince(15 * MIN, start + 16 * MIN) })).status).toBe(200)
})

it('REQ-063 (#223): the answer has only its known fields: no hostnames, addresses or error text', async () => {
  const { body } = await healthOf({ ...up, pingDb: async () => { throw new Error('mongodb+srv://user:secret@cluster.example.net') } })
  expect(Object.keys(body).sort()).toEqual(['copyAgeMinutes', 'database', 'errors15m', 'ok', 'pictures', 'version'])
  expect(JSON.stringify(body)).not.toMatch(/secret|example\.net|mongodb/)
})

it("REQ-063 (#223): the server's error hook counts each server error", async () => {
  await onRequestError(new Error('boom'), { path: '/', method: 'GET', headers: {} }, { routerKind: 'App Router', routePath: '/', routeType: 'render', renderSource: 'react-server-components', revalidateReason: undefined })
  expect(errorsSince(MIN)).toBe(1)
})
