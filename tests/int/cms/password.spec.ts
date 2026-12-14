import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { checkPassword } from '../../../src/cms/password'
import { type Cms, startCms } from './helpers'

const GOOD = 'three camels at sunset'
const ADMIN = 'admin@example.com'
const EDITOR = 'sara.khan@example.com'

describe('the password rule', () => {
  it.each([
    ['elevenchars', /12 characters/],
    ['', /12 characters/],
    ['password1234', /common/],
    ['Password-Password!', /common/],
    ['Admin@123456', /common/],
    ['123456789012', /common/],
    ['P@ssw0rd1234', /common/],
    ['Passw0rd2024!', /common/],
    ['1q2w3e4r5t6y', /common/],
    ['1qaz2wsx3edc', /common/],
    ['Michael12345', /common/],
    ['liverpool123', /common/],
    ['michaelmichael', /common/],
    ['aaaaaaaaaaaa', /common/],
    ['my-emirate-login', /emirate/i],
    ['EmirateHub2026', /emirate/i],
    ['sara.khan-2026!', /email/],
    ['SaraKhan-2026!', /email/],
  ])('REQ-051: refuses "%s"', (password, message) => {
    expect(checkPassword(password, EDITOR)).toMatch(message)
  })
  it.each([GOOD, 'q8#K!2$9@4&7zP', 'ثلاثة جمال عند الغروب', 'michael rides camels', 'x7Kp-29Qm-4Trz'])('REQ-051: accepts "%s"', (password) => {
    expect(checkPassword(password, EDITOR)).toBe(true)
  })
  it('REQ-051: a very short email name does not block ordinary words', () => {
    expect(checkPassword('three wicked camels', 'ed@example.com')).toBe(true)
  })
})

describe('accounts', () => {
  let cms: Cms
  let ids: { admin: string; editor: string }

  beforeAll(async () => {
    cms = await startCms()
  })
  afterAll(() => cms?.stop())
  beforeEach(async () => {
    await cms.payload.db.deleteMany({ collection: 'users', where: {} })
    const add = async (email: string, role: 'admin' | 'editor') => {
      const data = { email, password: GOOD, name: 'Test Person', role }
      return (await cms.payload.create({ collection: 'users', data })).id
    }
    ids = { admin: await add(ADMIN, 'admin'), editor: await add(EDITOR, 'editor') }
  })

  const signIn = (password: string) => cms.call('POST', '/users/login', { email: EDITOR, password })
  const lock = async () => {
    for (let i = 0; i < 5; i++) expect((await signIn('wrong password')).status).toBe(401)
  }

  it('REQ-051: a weak password is refused when an account is created, changed or reset', async () => {
    const admin = await cms.as(ADMIN, GOOD)
    const person = { email: 'new@example.com', name: 'New Person' }
    const created = await admin('POST', '/users', { ...person, password: 'password1234' })
    expect(created.status).toBe(400)
    // The admin form shows only this main message, so it must hold the reason.
    expect(created.body.errors[0].message).toMatch(/common/)
    expect((await admin('PATCH', `/users/${ids.editor}`, { password: 'sara.khan-2026' })).status).toBe(400)

    const token = await cms.payload.forgotPassword({
      collection: 'users',
      data: { email: EDITOR },
      disableEmail: true,
    })
    for (const password of ['short', 'sara.khan-2026']) {
      const reset = await cms.call('POST', '/users/reset-password', { token, password })
      expect(reset.status).toBe(400)
    }
    expect((await signIn(GOOD)).status).toBe(200)
  })

  it('REQ-051: "forgot password" says to ask an admin, and does not reveal who has an account', async () => {
    for (const email of [EDITOR, 'nobody@example.com']) {
      const res = await cms.call('POST', '/users/forgot-password', { email })
      expect(res.status).toBe(403)
      expect(res.body.errors[0].message).toMatch(/Ask an admin/)
    }
  })

  it('REQ-051: other changes still save without giving a password', async () => {
    const admin = await cms.as(ADMIN, GOOD)
    expect((await admin('PATCH', `/users/${ids.editor}`, { name: 'New Name' })).status).toBe(200)
    expect((await signIn(GOOD)).status).toBe(200)
  })

  it('REQ-051: the database and the API never hold a readable password', async () => {
    const admin = await cms.as(ADMIN, GOOD)
    const changed = await admin('PATCH', `/users/${ids.editor}`, { password: 'four falcons at dawn' })
    const stored = await cms.payload.db.connection.collection('users').find().toArray()
    expect(stored).toHaveLength(2)
    expect(JSON.stringify([stored, changed.body])).not.toMatch(/camels|falcons/)
  })

  it('REQ-051: a new password signs out everywhere else', async () => {
    const elsewhere = await cms.as(EDITOR, GOOD)
    const admin = await cms.as(ADMIN, GOOD)
    const changed = await admin('PATCH', `/users/${ids.editor}`, { password: 'four falcons at dawn' })
    expect(changed.status).toBe(200)
    expect((await elsewhere('GET', '/users/me')).body.user).toBeNull()
    expect((await signIn(GOOD)).status).toBe(401)
    expect((await signIn('four falcons at dawn')).status).toBe(200)
  })

  it('REQ-051: five wrong passwords lock the account, even for the right one', async () => {
    await lock()
    expect((await signIn(GOOD)).status).toBe(401)
  })

  it('REQ-051: four wrong passwords do not lock it', async () => {
    for (let i = 0; i < 4; i++) await signIn('wrong password')
    expect((await signIn(GOOD)).status).toBe(200)
  })

  it('REQ-051: the lock lasts 15 minutes, then the account opens again', async () => {
    await lock()
    const read = { collection: 'users', where: { id: { equals: ids.editor } } } as const
    const user = await cms.payload.db.findOne<{ id: string; lockUntil: string }>(read)
    const minutes = (new Date(user!.lockUntil).getTime() - Date.now()) / 60_000
    expect(minutes).toBeGreaterThan(14)
    expect(minutes).toBeLessThanOrEqual(15)

    const data = { lockUntil: new Date(Date.now() - 1000).toISOString() }
    await cms.payload.db.updateOne({ collection: 'users', id: ids.editor, data })
    expect((await signIn(GOOD)).status).toBe(200)
  })

  it('REQ-051: an admin can unlock an account, an editor or a stranger cannot', async () => {
    const admin = await cms.as(ADMIN, GOOD)
    const editor = await cms.as(EDITOR, GOOD)
    await lock()
    expect((await editor('POST', '/users/unlock', { email: EDITOR })).status).toBe(403)
    expect((await cms.call('POST', '/users/unlock', { email: EDITOR })).status).toBe(403)
    expect((await signIn(GOOD)).status).toBe(401)
    expect((await admin('POST', '/users/unlock', { email: EDITOR })).status).toBe(200)
    expect((await signIn(GOOD)).status).toBe(200)
  })
})
