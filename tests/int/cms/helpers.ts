import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { type Config, getPayload, handleEndpoints } from 'payload'
import sharp from 'sharp'

import { cmsConfig } from '../../../src/cms/config'
import type { PictureStorage } from '../../../src/cms/picture-storage'
import { refreshed } from '../../../src/cms/refresh'

const SITE = 'http://localhost:3000'
const SERVER = process.env.TEST_DATABASE_SERVER ?? 'mongodb://127.0.0.1:27018'

/** Starts Payload on its own new database and image folder. `stop` deletes both.
 * `extend` adds collections that exist only in a test. Pictures stay on the disk unless `pictures` names a bucket. */
export const startCms = async (extend?: (config: Config) => Config, { pictures = null }: { pictures?: PictureStorage | null } = {}) => {
  const name = `test-${randomUUID()}`
  const databaseUrl = `${SERVER}/${name}?replicaSet=rs0&directConnection=true`
  const mediaDir = await mkdtemp(path.join(tmpdir(), 'cms-media-'))
  const copyDir = await mkdtemp(path.join(tmpdir(), 'cms-copy-'))
  const config = cmsConfig({ databaseUrl, secret: randomUUID(), siteUrl: SITE }, { mediaDir, copyDir, extend, runSchedules: false, pictures })
  // Without a `key`, this is the same Payload that answers `request` below.
  const payload = await getPayload({ config })

  /** Calls Payload's API the way a browser would, so access rules apply. */
  const request = (path: string, init?: RequestInit) =>
    handleEndpoints({ config, request: new Request(SITE + path, init) })

  const call = async (method: string, path: string, body?: unknown, token?: string) => {
    const headers: Record<string, string> = {}
    if (token) headers.authorization = `JWT ${token}`
    // A form carries a file. The browser adds its content type by itself.
    if (!(body instanceof FormData)) headers['content-type'] = 'application/json'
    const sent = body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
    const res = await request(`/api${path}`, { method, headers, body: sent })
    return { status: res.status, body: await res.json() }
  }

  return {
    payload,
    copyDir,
    mediaDir,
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
      await refreshed()
      await payload.db.connection.dropDatabase()
      await payload.destroy()
      await rm(mediaDir, { recursive: true, force: true })
      await rm(copyDir, { recursive: true, force: true })
    },
  }
}

export type Cms = Awaited<ReturnType<typeof startCms>>

const PASSWORD = 'three camels at sunset'

/** Makes one admin and one editor, and signs both in. */
export const addStaff = async (cms: Cms) => {
  const add = async (name: string, role: 'admin' | 'editor') => {
    const email = `${name.toLowerCase()}@example.com`
    await cms.payload.create({ collection: 'users', data: { email, password: PASSWORD, name, role } })
    return cms.as(email, PASSWORD)
  }
  return { boss: await add('Boss', 'admin'), ed: await add('Ed', 'editor') }
}

/** Saves a small picture, and returns its ID. */
export const addPicture = async (cms: Cms, alt = 'A teal wall') => {
  const data = await sharp({ create: { width: 9, height: 9, channels: 3, background: 'teal' } }).png().toBuffer()
  const file = { data, mimetype: 'image/png', name: 'teal.png', size: data.length }
  return (await cms.payload.create({ collection: 'media', data: { alt }, file })).id
}

/** What the writing box saves for a few paragraphs, plus any other nodes. */
export const writing = (text: string, ...others: object[]) => ({
  root: {
    type: 'root',
    version: 1,
    direction: 'ltr',
    format: '',
    indent: 0,
    children: [paragraph({ type: 'text', version: 1, text, format: 0, mode: 'normal', style: '', detail: 0 }), ...others],
  },
})
export const paragraph = (...children: object[]) => ({
  type: 'paragraph',
  version: 1,
  direction: 'ltr',
  format: '',
  indent: 0,
  textFormat: 0,
  children,
})

/** REQ-082: saves an author for posts to link to, and returns its ID. */
export const addAuthor = async (cms: Cms, name = 'Sam') => (await cms.payload.create({ collection: 'authors', data: { name } })).id
