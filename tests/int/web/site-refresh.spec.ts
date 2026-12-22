import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { POST } from '../../../app/(site)/site-refresh/route'

const cleared = vi.hoisted(() => [] as unknown[][])
vi.mock('next/cache', () => ({
  revalidateTag: (...args: unknown[]) => cleared.push(args),
  revalidatePath: (...args: unknown[]) => cleared.push(['path', ...args]),
}))

const SECRET = 'a-test-secret-for-refreshing-the-site'
const ask = (secret?: string) =>
  POST(new Request('http://localhost:3000/site-refresh', { method: 'POST', headers: secret ? { 'x-refresh-secret': secret } : {} }))

beforeEach(() => {
  cleared.length = 0
  vi.stubEnv('REFRESH_SECRET', SECRET)
})
afterEach(() => vi.unstubAllEnvs())

it('REQ-068: the refresh address clears the cache for the right secret', async () => {
  expect((await ask(SECRET)).status).toBe(204)
  expect(cleared).toEqual([['content', { expire: 0 }], ['path', '/', 'layout']])
})

it('REQ-068: the refresh address refuses a wrong or missing secret, and looks like nothing is there', async () => {
  expect((await ask('wrong')).status).toBe(404)
  expect((await ask(`${SECRET}x`)).status).toBe(404)
  expect((await ask()).status).toBe(404)
  expect(cleared).toEqual([])
})

it('REQ-068: without a secret set, nobody can refresh', async () => {
  vi.stubEnv('REFRESH_SECRET', '')
  expect((await ask('')).status).toBe(404)
  expect(cleared).toEqual([])
})
