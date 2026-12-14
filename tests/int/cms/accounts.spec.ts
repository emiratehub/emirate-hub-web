import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { cmsConfig } from '../../../src/cms/config'
import { createAdmin } from '../../../src/cms/create-admin'
import { type Cms, startCms } from './helpers'

const PASSWORD = 'three camels at sunset'
const ADMIN = 'admin@example.com'
const EDITOR = 'editor@example.com'

let cms: Cms
let ids: { admin: string; editor: string }

beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())
beforeEach(async () => {
  await cms.payload.db.deleteMany({ collection: 'users', where: {} })
  ids = { admin: await add(ADMIN, 'admin'), editor: await add(EDITOR, 'editor') }
})

const add = async (email: string, role: 'admin' | 'editor') => {
  const data = { email, password: PASSWORD, name: 'Test Person', role }
  return (await cms.payload.create({ collection: 'users', data })).id
}
const roleOf = async (id: string) =>
  (await cms.payload.findByID({ collection: 'users', id })).role
const admins = async () =>
  (await cms.payload.count({ collection: 'users', where: { role: { equals: 'admin' } } })).totalDocs
const newPerson = { email: 'new@example.com', password: PASSWORD, name: 'New Person' }

it('REQ-001: an admin and an editor can each sign in', async () => {
  for (const [email, role] of [[ADMIN, 'admin'], [EDITOR, 'editor']]) {
    const me = await (await cms.as(email, PASSWORD))('GET', '/users/me')
    expect(me.body.user).toMatchObject({ email, role })
  }
})

it('REQ-001: a sign-in lasts seven days', async () => {
  const res = await cms.call('POST', '/users/login', { email: ADMIN, password: PASSWORD })
  const days = (res.body.exp - Date.now() / 1000) / 86400
  expect(days).toBeCloseTo(7, 2)
})

it('REQ-001: a stranger cannot list accounts or create one', async () => {
  expect((await cms.call('GET', '/users')).status).toBe(403)
  expect((await cms.call('POST', '/users', { ...newPerson, role: 'admin' })).status).toBe(403)
})

it('REQ-001: the first-account web page is blocked', async () => {
  await cms.payload.db.deleteMany({ collection: 'users', where: {} })
  const res = await cms.call('POST', '/users/first-register', newPerson)
  expect(res.status).toBe(403)
  expect(res.body.errors[0].message).toMatch(/create-admin/)
  expect((await cms.payload.count({ collection: 'users' })).totalDocs).toBe(0)
})

it('REQ-001: an editor sees and changes only their own account', async () => {
  const editor = await cms.as(EDITOR, PASSWORD)
  expect((await editor('GET', '/users')).body.docs.map((d: { id: string }) => d.id)).toEqual([ids.editor])
  expect((await editor('PATCH', `/users/${ids.editor}`, { name: 'New Name' })).status).toBe(200)
  expect((await editor('PATCH', `/users/${ids.admin}`, { name: 'Hacked' })).status).toBeGreaterThanOrEqual(403)
  expect((await cms.payload.findByID({ collection: 'users', id: ids.admin })).name).toBe('Test Person')
})

it('REQ-001: an editor cannot make themselves admin', async () => {
  await (await cms.as(EDITOR, PASSWORD))('PATCH', `/users/${ids.editor}`, { role: 'admin' })
  expect(await roleOf(ids.editor)).toBe('editor')
})

it('REQ-001: an editor cannot create or delete accounts', async () => {
  const editor = await cms.as(EDITOR, PASSWORD)
  expect((await editor('POST', '/users', { ...newPerson, role: 'admin' })).status).toBe(403)
  expect((await editor('DELETE', `/users/${ids.admin}`)).status).toBe(403)
  expect((await editor('DELETE', `/users/${ids.editor}`)).status).toBe(403)
})

it('REQ-001: a new account is an editor unless an admin says otherwise', async () => {
  const admin = await cms.as(ADMIN, PASSWORD)
  expect((await admin('POST', '/users', newPerson)).body.doc.role).toBe('editor')
  const other = { ...newPerson, email: 'other@example.com', role: 'admin' }
  expect((await admin('POST', '/users', other)).body.doc.role).toBe('admin')
})

it('REQ-001: losing the admin role takes effect straight away', async () => {
  const second = await add('second@example.com', 'admin')
  const secondAdmin = await cms.as('second@example.com', PASSWORD)
  expect((await secondAdmin('GET', '/users')).body.totalDocs).toBe(3)
  await cms.payload.update({ collection: 'users', id: second, data: { role: 'editor' } })
  expect((await secondAdmin('GET', '/users')).body.totalDocs).toBe(1)
})

it('REQ-005: the last admin cannot be deleted', async () => {
  const res = await (await cms.as(ADMIN, PASSWORD))('DELETE', `/users/${ids.admin}`)
  expect(res.status).toBe(400)
  expect(res.body.errors[0].message).toMatch(/only admin/)
  expect(await admins()).toBe(1)
})

it('REQ-005: the last admin cannot become an editor', async () => {
  const res = await (await cms.as(ADMIN, PASSWORD))('PATCH', `/users/${ids.admin}`, { role: 'editor' })
  expect(res.status).toBe(400)
  expect(await roleOf(ids.admin)).toBe('admin')
})

it('REQ-005: one request cannot demote or delete every admin', async () => {
  await add('second@example.com', 'admin')
  const admin = await cms.as(ADMIN, PASSWORD)
  await admin('PATCH', '/users?where[role][equals]=admin', { role: 'editor' })
  expect(await admins()).toBeGreaterThanOrEqual(1)

  await cms.payload.update({ collection: 'users', where: {}, data: { role: 'admin' } })
  await admin('DELETE', '/users?where[role][equals]=admin')
  expect(await admins()).toBeGreaterThanOrEqual(1)
})

it('REQ-005: two admins removing each other at the same moment leaves one', async () => {
  const second = await add('second@example.com', 'admin')
  const one = await cms.as(ADMIN, PASSWORD)
  const two = await cms.as('second@example.com', PASSWORD)
  for (let round = 0; round < 10; round++) {
    await Promise.all([
      one('PATCH', `/users/${second}`, { role: 'editor' }),
      two('PATCH', `/users/${ids.admin}`, { role: 'editor' }),
    ])
    expect(await admins()).toBeGreaterThanOrEqual(1)
    for (const id of [ids.admin, second]) {
      await cms.payload.update({ collection: 'users', id, data: { role: 'admin' } })
    }
  }
})

it('REQ-005: an admin can be removed while another remains', async () => {
  const second = await add('second@example.com', 'admin')
  const admin = await cms.as(ADMIN, PASSWORD)
  expect((await admin('DELETE', `/users/${second}`)).status).toBe(200)
  expect(await admins()).toBe(1)
})

it('REQ-001: signing in at the same moment never undoes a change to the account', async () => {
  const admin = await cms.as(ADMIN, PASSWORD)
  for (const wait of [0, 20, 60, 100, 140, 180, 220]) {
    const id = await add(`second${wait}@example.com`, 'admin')
    const login = cms.call('POST', '/users/login', { email: `second${wait}@example.com`, password: PASSWORD })
    await new Promise((done) => setTimeout(done, wait))
    const change = await admin('PATCH', `/users/${id}`, { role: 'editor', name: 'New Name' })
    await login
    if (change.status !== 200) continue // Refused, so there is nothing to undo.
    const account = await cms.payload.findByID({ collection: 'users', id })
    expect(account, `after ${wait} ms`).toMatchObject({ role: 'editor', name: 'New Name' })
  }
})

it('REQ-001: the sign-in cookie and other sites are locked down', async () => {
  const { config } = cms.payload
  expect(config.cors).toEqual(['http://localhost:3000'])
  expect([...new Set(config.csrf)]).toEqual(['http://localhost:3000'])
  const live = await cmsConfig({ databaseUrl: 'mongodb://unused', secret: 'x', siteUrl: 'https://example.com' })
  const { auth } = live.collections.find((c) => c.slug === 'users')!
  expect(auth.cookies).toMatchObject({ secure: true, sameSite: 'Lax' })
})

it('REQ-055: create-admin has no built-in email or password', async () => {
  await cms.payload.db.deleteMany({ collection: 'users', where: {} })
  for (const input of [{ ...newPerson, email: '' }, { ...newPerson, password: '' }, { ...newPerson, name: ' ' }]) {
    await expect(createAdmin(cms.payload, input)).rejects.toThrow()
  }
  expect(await admins()).toBe(0)
  await createAdmin(cms.payload, newPerson)
  expect(await admins()).toBe(1)
})
