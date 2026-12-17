import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { NextRequest } from 'next/server'
import { afterAll, beforeAll, expect, it } from 'vitest'

import { NOT_FOUND_ADDRESS, proxy } from '../../../proxy'

let dir: string
const before = process.env.CONTENT_COPY_DIR
beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'known-'))
  process.env.CONTENT_COPY_DIR = dir
})
afterAll(async () => {
  process.env.CONTENT_COPY_DIR = before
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

it('REQ-070: a preview always reaches the page, which may show a draft', async () => {
  await save('services', ['visas'])
  expect(await sentTo('/services/draft-one', '__prerender_bypass=x; payload-token=y')).toBeNull()
})
