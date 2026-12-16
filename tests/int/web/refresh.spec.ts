import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { type Cms, startCms } from '../cms/helpers'

const cleared = vi.hoisted(() => [] as unknown[][])
vi.mock('next/cache', () => ({ revalidateTag: (...args: unknown[]) => cleared.push(args) }))

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())
beforeEach(() => {
  cleared.length = 0
})

const offer = { title: 'Offer', webName: 'offer-r', type: 'offer', position: 1 }
let n = 0
const named = () => ({ ...offer, webName: `offer-${++n}` })
const publish = () => cms.payload.create({ collection: 'services', data: { ...named(), _status: 'published' } as never })

it('REQ-010: publishing clears the website copy at once', async () => {
  const made = await publish()
  expect(cleared).toEqual([['content', { expire: 0 }]])
  await cms.payload.delete({ collection: 'services', id: made.id })
})

it('REQ-010: saving a draft leaves the website copy alone', async () => {
  const made = await cms.payload.create({ collection: 'services', data: { ...named(), _status: 'draft' } as never, draft: true })
  await cms.payload.update({ collection: 'services', id: made.id, data: { title: 'Draft title' }, draft: true })
  await cms.payload.updateGlobal({ slug: 'home', data: { _status: 'draft' } as never, draft: true })
  expect(cleared).toEqual([])
  await cms.payload.delete({ collection: 'services', id: made.id })
})

it('REQ-010: unpublishing, deleting, and saving a settings page each clear it', async () => {
  const made = await publish()
  cleared.length = 0
  await cms.payload.update({ collection: 'services', id: made.id, data: { _status: 'draft' } as never })
  await cms.payload.delete({ collection: 'services', id: made.id })
  await cms.payload.updateGlobal({ slug: 'brand', data: { primary: '#E02126' } as never })
  expect(cleared.length).toBe(3)
})

it('REQ-010: saves the website never shows, such as accounts, clear nothing', async () => {
  await cms.payload.create({ collection: 'users', data: { email: 'r@example.com', name: 'R', role: 'editor', password: 'three camels at sunset' } as never })
  expect(cleared).toEqual([])
})

it('REQ-010: a failed sign-in, which only writes to the action log, leaves the website copy alone', async () => {
  const res = await cms.call('POST', '/users/login', { email: 'nobody@example.com', password: 'wrong-password-here' })
  expect(res.status).toBe(401)
  expect(cleared).toEqual([])
})
