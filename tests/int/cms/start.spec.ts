import { afterAll, beforeAll, expect, it } from 'vitest'

import { type Cms, startCms } from './helpers'

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

it('starts on a new database and answers', async () => {
  const res = await cms.request('/api/users/me')
  expect(res.status).toBe(200)
  expect((await res.json()).user).toBeNull()
})

it('can save to a brand new database straight away', async () => {
  const user = await cms.payload.create({
    collection: 'users',
    data: {
      email: 'first@example.com',
      password: 'three camels at sunset',
      name: 'First Person',
      role: 'admin',
    },
  })
  expect(user.email).toBe('first@example.com')
})
