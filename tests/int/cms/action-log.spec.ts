import sharp from 'sharp'
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { createAdmin } from '../../../src/cms/create-admin'
import { type Cms, startCms } from './helpers'

const PASSWORD = 'three camels at sunset'
const BOSS = 'Boss (boss@example.com)'
const ED = 'Ed (ed@example.com)'

type Entry = Record<'action' | 'area' | 'createdAt' | 'expiresAt' | 'item' | 'itemId' | 'person', string> & {
  id: string
  fields?: string[]
}

let cms: Cms
let boss: Awaited<ReturnType<Cms['as']>>
let ed: typeof boss
let edId: string

const open = () => true
beforeAll(async () => {
  // Phase 2 adds the real content. These two stand in for it.
  cms = await startCms((config) => ({
    ...config,
    collections: [
      ...(config.collections ?? []),
      {
        slug: 'notes',
        admin: { useAsTitle: 'title' },
        trash: true,
        versions: { drafts: true },
        access: { create: open, read: open, update: open, delete: open },
        fields: [
          { name: 'title', type: 'text' },
          { name: 'body', label: 'Main text', type: 'text' },
          { name: 'picture', type: 'upload', relationTo: 'media' },
        ],
      },
    ],
    globals: [
      ...(config.globals ?? []),
      {
        slug: 'contact',
        label: 'Contact details',
        access: { update: open },
        fields: [{ name: 'phone', type: 'text' }],
      },
    ],
  }))
})
afterAll(() => cms?.stop())
afterEach(() => vi.restoreAllMocks())
beforeEach(async () => {
  for (const collection of ['users', 'notes'] as never[]) {
    await cms.payload.db.deleteMany({ collection, where: {} })
  }
  const add = async (name: string, role: 'admin' | 'editor') => {
    const data = { email: `${name.toLowerCase()}@example.com`, password: PASSWORD, name, role }
    return (await cms.payload.create({ collection: 'users', data })).id
  }
  await add('Boss', 'admin')
  edId = await add('Ed', 'editor')
  boss = await cms.as('boss@example.com', PASSWORD)
  ed = await cms.as('ed@example.com', PASSWORD)
  await clear()
})

const clear = () => cms.payload.db.deleteMany({ collection: 'action-log', where: {} })
const entries = async () => {
  const found = await cms.payload.find({ collection: 'action-log', sort: 'createdAt', pagination: false })
  return found.docs as unknown as Entry[]
}
const actions = async () => (await entries()).map((e) => e.action)
const makeNote = async () => {
  const { doc } = (await ed('POST', '/notes', { title: 'Visas', body: 'One', _status: 'draft' })).body
  await clear()
  return doc.id as string
}
/** Makes saving an entry fail, after letting some through. */
const breakTheLog = ({ after = 0 } = {}) => {
  const create = cms.payload.db.create
  let saved = 0
  vi.spyOn(cms.payload.db, 'create').mockImplementation((args) =>
    args.collection === 'action-log' && saved++ >= after ? Promise.reject(new Error('disk full')) : create.call(cms.payload.db, args),
  )
}

it('REQ-050: creating, changing, binning, restoring and deleting are recorded with the person', async () => {
  const id = await makeNote()
  await ed('PATCH', `/notes/${id}?draft=true`, { body: 'Two' })
  expect(await entries()).toMatchObject([
    { action: 'draft saved', person: ED, area: 'Notes', itemId: id, item: 'Visas', fields: ['Main text'] },
  ])
  await clear()
  await ed('POST', '/notes', { title: 'New' })
  await ed('PATCH', `/notes/${id}`, { deletedAt: new Date().toISOString() })
  await ed('PATCH', `/notes/${id}?trash=true`, { deletedAt: null })
  await boss('DELETE', `/notes/${id}`)
  const all = await entries()
  expect(all.map((e) => e.action)).toEqual(['created', 'binned', 'restored', 'deleted'])
  expect(all.at(-1)).toMatchObject({ person: BOSS, item: 'Visas', itemId: id })
})

it('REQ-050: saving a draft, publishing and unpublishing are told apart', async () => {
  const id = await makeNote()
  await ed('PATCH', `/notes/${id}?draft=true`, { body: 'Two' })
  await ed('PATCH', `/notes/${id}`, { _status: 'published' })
  await ed('PATCH', `/notes/${id}?draft=true`, { body: 'Three', _status: 'draft' })
  await ed('PATCH', `/notes/${id}`, { _status: 'draft' })
  expect(await actions()).toEqual(['draft saved', 'published', 'draft saved', 'unpublished'])
})

it('REQ-050: a change to many items at once records each one', async () => {
  const one = await makeNote()
  const two = await makeNote()
  await ed('PATCH', '/notes?where[title][equals]=Visas', { _status: 'published' })
  const all = await entries()
  expect(all.map((e) => e.action)).toEqual(['published', 'published'])
  expect(all.map((e) => e.itemId).sort()).toEqual([one, two].sort())
})

it('REQ-050: an untouched picture is not listed as changed', async () => {
  const data = await sharp({ create: { width: 9, height: 9, channels: 3, background: 'teal' } }).png().toBuffer()
  const file = { data, mimetype: 'image/png', name: 'a.png', size: data.length }
  const picture = (await cms.payload.create({ collection: 'media', data: { alt: 'Teal' }, file })).id
  const { doc } = (await ed('POST', '/notes', { title: 'Visas', picture })).body
  await clear()
  await ed('PATCH', `/notes/${doc.id}?depth=2`, { title: 'Tax' })
  expect((await entries())[0].fields).toEqual(['Title'])
})

it('REQ-050: a change cannot be hidden by asking for only part of the answer', async () => {
  const id = await makeNote()
  await ed('PATCH', `/notes/${id}?select[picture]=true`, { body: 'Two' })
  await ed('POST', '/notes?select[picture]=true', { title: 'Tax' })
  await ed('PATCH', `/users/${edId}?select[role]=true`, { name: 'Eddy' })
  await ed('POST', '/globals/contact?select[id]=true', { phone: '052' })
  expect(await entries()).toMatchObject([
    { action: 'draft saved', item: 'Visas', fields: ['Main text'] },
    { action: 'created', item: 'Tax' },
    { action: 'changed', area: 'Accounts', fields: ['Full name'] },
    { action: 'changed', area: 'Contact details', fields: ['Phone'] },
  ])
})

it('REQ-050: changing a settings page is recorded', async () => {
  await ed('POST', '/globals/contact', { phone: '050' })
  await ed('POST', '/globals/contact', { phone: '051' })
  expect(await entries()).toMatchObject([
    { action: 'changed', area: 'Contact details', person: ED },
    { action: 'changed', area: 'Contact details', person: ED, fields: ['Phone'] },
  ])
})

it('REQ-050: signing in, signing out and a wrong password are recorded', async () => {
  const me = await cms.as('ed@example.com', PASSWORD)
  await me('POST', '/users/logout', {})
  await cms.call('POST', '/users/login', { email: ' ED@example.com ', password: 'wrong password' })
  const all = await entries()
  expect(all.map((e) => e.action)).toEqual(['signed in', 'signed out', 'sign-in failed'])
  expect(all.map((e) => e.person)).toEqual([ED, ED, ED])
})

it('REQ-050: locking and unlocking an account are recorded', async () => {
  const login = { email: 'ed@example.com', password: 'wrong password' }
  for (let i = 0; i < 5; i++) await cms.call('POST', '/users/login', login)
  expect(await actions()).toEqual([...Array(4).fill('sign-in failed'), 'locked out'])
  await clear()
  await boss('POST', '/users/unlock', { email: 'ed@example.com' })
  expect(await entries()).toMatchObject([{ action: 'unlocked', person: BOSS, item: 'Ed', itemId: edId }])
})

it('REQ-050: an unknown email is recorded only as "unknown account"', async () => {
  // People sometimes type their password in the email box.
  await cms.call('POST', '/users/login', { email: 'my-secret-password', password: 'x' })
  const all = await entries()
  expect(all).toMatchObject([{ action: 'sign-in failed', person: 'Unknown account' }])
  expect(JSON.stringify(all)).not.toContain('my-secret')
})

it('REQ-050: creating an account and changing a role are recorded', async () => {
  const person = { email: 'new@example.com', password: PASSWORD, name: 'New' }
  const { id } = (await boss('POST', '/users', person)).body.doc
  await boss('PATCH', `/users/${id}`, { role: 'admin' })
  expect(await entries()).toMatchObject([
    { action: 'created', person: BOSS, area: 'Accounts', item: 'New' },
    { action: 'role changed', person: BOSS, item: 'New' },
  ])
})

it('REQ-050: an account made with the command is recorded as made by the system', async () => {
  await createAdmin(cms.payload, { email: 'cli@example.com', password: PASSWORD, name: 'Cli' })
  expect(await entries()).toMatchObject([{ action: 'created', person: 'System', item: 'Cli' }])
})

it('REQ-050: a password change is recorded without the password', async () => {
  await boss('PATCH', `/users/${edId}`, { password: 'four falcons at dawn', name: 'Eddy' })
  const token = await cms.payload.forgotPassword({
    collection: 'users',
    data: { email: 'ed@example.com' },
    disableEmail: true,
  })
  await cms.call('POST', '/users/reset-password', { token, password: 'five dhows at midday' })
  const all = await entries()
  expect(all.map((e) => e.action)).toEqual(['password changed', 'changed', 'password changed', 'signed in'])
  expect(JSON.stringify(all)).not.toMatch(/falcons|dhows|hash|salt/)
})

it('REQ-050: nobody can create, change or delete an entry, and an editor cannot read them', async () => {
  await ed('POST', '/notes', { title: 'New' })
  const [entry] = await entries()
  expect((await boss('GET', '/action-log')).status).toBe(200)
  for (const person of [boss, ed]) {
    expect((await person('POST', '/action-log', { action: 'created' })).status).toBe(403)
    expect((await person('PATCH', `/action-log/${entry.id}`, { person: 'X' })).status).toBe(403)
    expect((await person('DELETE', `/action-log/${entry.id}`)).status).toBe(403)
    await person('DELETE', '/action-log?where[action][exists]=true')
  }
  expect((await ed('GET', '/action-log')).status).toBe(403)
  expect((await cms.call('GET', '/action-log')).status).toBe(403)
  expect(await entries()).toEqual([entry])
})

it('REQ-050: if the entry cannot be saved, the change is undone', async () => {
  const id = await makeNote()
  const note = async () => cms.payload.findByID({ collection: 'notes' as never, id, draft: true })
  const before = await note()
  breakTheLog()
  expect((await ed('PATCH', `/notes/${id}`, { title: 'Changed' })).status).toBe(500)
  expect((await ed('PATCH', '/notes?where[title][equals]=Visas', { title: 'Changed' })).status).toBe(500)
  expect((await boss('DELETE', `/notes/${id}`)).status).toBe(500)
  expect((await boss('DELETE', '/notes?where[title][equals]=Visas')).status).toBe(500)
  expect((await ed('POST', '/notes', { title: 'New' })).status).toBe(500)
  vi.restoreAllMocks()
  expect(await note()).toEqual(before)
  expect((await cms.payload.count({ collection: 'notes' as never })).totalDocs).toBe(1)
})

it.each([0, 1, 3])('REQ-050: a bulk change is all undone if an entry fails after %i worked', async (after) => {
  for (let i = 0; i < 5; i++) await makeNote()
  const notes = { collection: 'notes' as never, pagination: false, sort: 'id' } as const
  const before = (await cms.payload.find(notes)).docs
  breakTheLog({ after })
  expect((await ed('PATCH', '/notes?where[title][equals]=Visas', { title: 'Changed' })).status).toBe(500)
  vi.restoreAllMocks()
  breakTheLog({ after })
  expect((await boss('DELETE', '/notes?where[title][equals]=Visas')).status).toBe(500)
  vi.restoreAllMocks()
  expect((await cms.payload.find(notes)).docs).toEqual(before)
  expect(await entries()).toEqual([])
})

it('REQ-050: a password reset is undone if it cannot be recorded', async () => {
  const data = { email: 'ed@example.com' }
  const token = await cms.payload.forgotPassword({ collection: 'users', data, disableEmail: true })
  breakTheLog()
  const reset = { token, password: 'five dhows at midday' }
  expect((await cms.call('POST', '/users/reset-password', reset)).status).toBe(500)
  vi.restoreAllMocks()
  await expect(cms.as('ed@example.com', 'five dhows at midday')).rejects.toThrow()
  await cms.as('ed@example.com', PASSWORD)
})

it('REQ-050: invented field names are not recorded', async () => {
  const id = await makeNote()
  await ed('PATCH', `/notes/${id}`, { body: 'Two', 'Approved by Boss': 'yes', ['x'.repeat(50_000)]: 1 })
  expect((await entries()).map((e) => e.fields)).toEqual([['Main text']])
})

it('REQ-050: restoring and rewriting in one request records both', async () => {
  const id = await makeNote()
  await ed('PATCH', `/notes/${id}`, { deletedAt: new Date().toISOString() })
  await clear()
  await ed('PATCH', `/notes/${id}?trash=true`, { deletedAt: null, body: 'Two', _status: 'published' })
  expect(await entries()).toMatchObject([
    { action: 'restored' },
    { action: 'published', fields: ['Main text'] },
  ])
})

it('REQ-050: image changes are recorded clearly', async () => {
  const picture = async (background: string) => {
    const create = { width: 9, height: 9, channels: 3, background } as const
    const body = new FormData()
    const data = Buffer.from(await sharp({ create }).png().toBuffer())
    body.set('file', new File([data], 'a.png', { type: 'image/png' }))
    body.set('_payload', JSON.stringify({ alt: 'Colour' }))
    return body
  }
  const { id } = (await ed('POST', '/media', await picture('teal'))).body.doc
  await ed('PATCH', `/media/${id}`, { alt: 'Teal' })
  await ed('PATCH', `/media/${id}`, await picture('red'))
  const all = await entries()
  expect(all.map((e) => e.action)).toEqual(['created', 'changed', 'changed'])
  expect(all[1].fields).toEqual(['Alt text'])
  expect(all[2].fields).toContain('Picture')
})

it('REQ-050: changing when an account was created is recorded', async () => {
  await boss('PATCH', `/users/${edId}`, { createdAt: '2020-01-01T00:00:00.000Z' })
  expect(await entries()).toMatchObject([{ action: 'changed', fields: ['createdAt'] }])
})

it('REQ-050: if the log is broken, a wrong password still gets the usual answer', async () => {
  breakTheLog()
  const res = await cms.call('POST', '/users/login', { email: 'ed@example.com', password: 'wrong password' })
  expect(res.status).toBe(401)
})

it('REQ-050: every collection and settings page is covered', async () => {
  const { collections, globals } = cms.payload.config
  // Payload's own housekeeping, such as each person's column choices, is not recorded. Nor is the Claude connector's
  // sign-in housekeeping and problem list (ADR-0031): the server log records each sign-in, and changes made through Claude are recorded.
  const ours = collections.filter(({ slug }) => slug !== 'action-log' && !['payload-', 'oauth-', 'mcp-'].some((prefix) => slug.startsWith(prefix)))
  expect(ours.map(({ slug }) => slug)).toEqual(expect.arrayContaining(['users', 'media', 'notes']))
  for (const { hooks, slug } of ours) {
    const names = [...hooks.afterChange, ...hooks.beforeDelete].map((hook) => hook.name)
    expect(names, slug).toEqual(expect.arrayContaining(['recordChange', 'recordDelete']))
  }
  expect(globals.map(({ slug }) => slug)).toContain('contact')
  for (const { hooks, slug } of globals) {
    expect(hooks.afterChange.map((hook) => hook.name), slug).toContain('recordGlobalChange')
  }
})

it('REQ-050: entries are deleted after 12 months', async () => {
  await ed('POST', '/notes', { title: 'New' })
  const [entry] = await entries()
  const expected = new Date(entry.createdAt)
  expected.setFullYear(expected.getFullYear() + 1)
  expect(Math.abs(new Date(entry.expiresAt).getTime() - expected.getTime())).toBeLessThan(5000)

  const { collection } = cms.payload.db.collections['action-log']
  const index = (await collection.indexes()).find((i) => i.key.expiresAt)
  expect(index?.expireAfterSeconds).toBe(0)
  expect((await collection.findOne({}))?.expiresAt).toBeInstanceOf(Date)
})
