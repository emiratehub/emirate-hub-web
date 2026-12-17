import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { createHash } from 'node:crypto'

import { NextRequest } from 'next/server'
import { jwtSign } from 'payload'
import { afterAll, beforeAll, expect, it } from 'vitest'

import { NOT_FOUND_ADDRESS, proxy } from '../../../proxy'
import { clearCopyFailed, markCopyFailed } from '../../../src/web/copy'

let dir: string
const before = { dir: process.env.CONTENT_COPY_DIR, secret: process.env.PAYLOAD_SECRET }
beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'known-'))
  process.env.CONTENT_COPY_DIR = dir
  process.env.PAYLOAD_SECRET = 'a-secret-only-for-this-test'
})
afterAll(async () => {
  process.env.CONTENT_COPY_DIR = before.dir
  process.env.PAYLOAD_SECRET = before.secret
  await rm(dir, { recursive: true, force: true })
})

const visit = (address: string, cookie?: string) =>
  proxy(new NextRequest(`https://example.test${address}`, { headers: cookie ? { cookie } : {} }))
/** Where the proxy sends the visit: the 404 address, or nowhere (null) when the page decides. */
const sentTo = async (address: string, cookie?: string) => {
  const rewrite = (await visit(address, cookie)).headers.get('x-middleware-rewrite')
  return rewrite ? new URL(rewrite).pathname : null
}
const save = (part: string, names: string[]) => writeFile(path.join(dir, `${part}.json`), JSON.stringify(names.map((webName) => ({ webName }))))

it('REQ-070: with no saved copy, every address reaches its page', async () => {
  expect(await sentTo('/services/anything')).toBeNull()
})

it('REQ-070: a made-up service or post address goes straight to the one 404 page', async () => {
  await save('services', ['visas'])
  await save('posts', ['first-post'])
  expect(await sentTo('/services/visas')).toBeNull()
  expect(await sentTo('/blog/first-post')).toBeNull()
  expect(await sentTo('/services/made-up')).toBe(NOT_FOUND_ADDRESS)
  expect(await sentTo('/blog/made-up')).toBe(NOT_FOUND_ADDRESS)
  expect(await sentTo('/services/Not%20A%20Name')).toBe(NOT_FOUND_ADDRESS)
  // Other pages are left to themselves.
  expect(await sentTo('/services')).toBeNull()
  expect(await sentTo('/about')).toBeNull()
})

it('REQ-070: a newly published service is found once the copy changes', async () => {
  await save('services', ['visas'])
  expect(await sentTo('/services/new-one')).toBe(NOT_FOUND_ADDRESS)
  await new Promise((done) => setTimeout(done, 20))
  await save('services', ['visas', 'new-one'])
  expect(await sentTo('/services/new-one')).toBeNull()
})

/** A sign-in cookie as Payload makes it: signed with the key Payload derives from PAYLOAD_SECRET. */
const signIn = async (secret = process.env.PAYLOAD_SECRET ?? '', seconds = 600) => {
  const key = createHash('sha256').update(secret).digest('hex').slice(0, 32)
  const { token } = await jwtSign({ fieldsToSign: { id: 'u1', collection: 'users', email: 'editor@example.test' }, secret: key, tokenExpiration: seconds })
  return token
}

it('REQ-070: a signed-in preview always reaches the page, which may show a draft', async () => {
  await save('services', ['visas'])
  expect(await sentTo('/services/draft-one', `__prerender_bypass=x; payload-token=${await signIn()}`)).toBeNull()
})

it('REQ-070: a made-up preview or sign-in cookie does not skip the check', async () => {
  await save('services', ['visas'])
  expect(await sentTo('/services/made-up', '__prerender_bypass=x')).toBe(NOT_FOUND_ADDRESS)
  expect(await sentTo('/services/made-up', '__prerender_bypass=x; payload-token=made-up')).toBe(NOT_FOUND_ADDRESS)
  const otherKey = await signIn('another-secret')
  expect(await sentTo('/services/made-up', `__prerender_bypass=x; payload-token=${otherKey}`)).toBe(NOT_FOUND_ADDRESS)
  const expired = await signIn(undefined, -60)
  expect(await sentTo('/services/made-up', `__prerender_bypass=x; payload-token=${expired}`)).toBe(NOT_FOUND_ADDRESS)
})

it('REQ-070: a malformed address goes to the 404, not an error', async () => {
  await save('services', ['visas'])
  expect(await sentTo('/services/%zz')).toBe(NOT_FOUND_ADDRESS)
  expect(await sentTo('/blog/%E0%A4%A')).toBe(NOT_FOUND_ADDRESS)
})

it('REQ-068: while the last copy write has failed, the check is skipped and the page decides', async () => {
  await save('services', ['visas'])
  markCopyFailed(dir)
  try {
    expect(await sentTo('/services/new-one')).toBeNull()
  } finally {
    await clearCopyFailed(dir)
  }
  expect(await sentTo('/services/new-one')).toBe(NOT_FOUND_ADDRESS)
})
