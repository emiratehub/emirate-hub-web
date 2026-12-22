import { chmod, readdir, readFile, utimes, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Home } from '../../../payload-types'
import { refreshed, saveCopy } from '../../../src/cms/refresh'
import { copyFailed, readCopy, writeCopy } from '../../../src/web/copy'
import { homeSections } from '../../../src/web/home'
import { NoContentError, NoCopyError, readFrom } from '../../../src/web/source'
import { addPicture, type Cms, startCms } from '../cms/helpers'

vi.mock('next/cache', () => ({ revalidateTag: () => {}, revalidatePath: () => {} }))

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

const service = (webName: string) => ({ title: webName, webName, type: 'offer', position: 1 })
const servicesInCopy = async () => (await readCopy<{ webName: string }[]>('services', cms.copyDir)).map((s) => s.webName)

it('REQ-068: publishing rewrites the copy once the save is final, and saving a draft does not', async () => {
  await cms.payload.create({ collection: 'services', data: { ...service('copy-published'), _status: 'published' } as never })
  await refreshed()
  expect(await servicesInCopy()).toContain('copy-published')

  const draft = await cms.payload.create({ collection: 'services', data: { ...service('copy-draft'), _status: 'draft' } as never, draft: true })
  await refreshed()
  expect(await servicesInCopy()).not.toContain('copy-draft')
  await cms.payload.delete({ collection: 'services', id: draft.id })
})

it('REQ-015: the copy holds only published content, as a visitor would see it', async () => {
  const made = await cms.payload.create({ collection: 'services', data: { ...service('copy-later'), _status: 'published' } as never })
  await cms.payload.update({ collection: 'services', id: made.id, data: { title: 'A draft title nobody sees' }, draft: true })
  await refreshed()
  const files = await readdir(cms.copyDir)
  const all = (await Promise.all(files.map((f) => readFile(path.join(cms.copyDir, f), 'utf8')))).join('\n')
  expect(all).not.toContain('A draft title nobody sees')
  expect(all).not.toContain('copy-draft')
  expect(files).toEqual(expect.arrayContaining(['home.json', 'services.json', 'posts.json', 'settings.json', 'pictures.json']))
})

it('REQ-068: the copy lists the picture files that published content uses, and no others', async () => {
  const used = await addPicture(cms, 'Used')
  await addPicture(cms, 'Not used')
  await cms.payload.create({ collection: 'testimonials', data: { name: 'Pictured', quote: 'Good', rating: '5', picture: used, _status: 'published' } as never })
  await refreshed()
  const pictures = await readCopy<string[]>('pictures', cms.copyDir)
  const media = await cms.payload.find({ collection: 'media', limit: 0 })
  const usedFile = media.docs.find((m) => m.alt === 'Used')?.filename
  const unusedFile = media.docs.find((m) => m.alt === 'Not used')?.filename
  expect(pictures).toContain(usedFile)
  expect(pictures).not.toContain(unusedFile)
})

it('REQ-068: a missing file is reported as no copy', async () => {
  await expect(readCopy('nothing-here', cms.copyDir)).rejects.toBeInstanceOf(NoCopyError)
})

it('REQ-068: with Payload down, auto shows the copy and logs it', async () => {
  const log = vi.fn()
  const down = () => Promise.reject(new Error('connect ECONNREFUSED'))
  const read = await readFrom('services', { cms: down, copy: () => readCopy('services', cms.copyDir), empty: [] }, { source: 'auto', log })
  expect((read as { webName: string }[]).map((s) => s.webName)).toContain('copy-published')
  expect(log).toHaveBeenCalledWith('content source: Payload did not answer, using the saved copy for services')
})

it('REQ-068: with neither Payload nor a copy, the try-again page shows', async () => {
  const down = () => Promise.reject(new Error('connect ECONNREFUSED'))
  const read = readFrom('home', { cms: down, copy: () => readCopy('nothing-here', cms.copyDir), empty: null }, { source: 'auto', log: () => {} })
  await expect(read).rejects.toBeInstanceOf(NoContentError)
})

it('Review focus: a failed write leaves the old copy in place, whole', async () => {
  const before = await readFile(path.join(cms.copyDir, 'services.json'), 'utf8')
  await chmod(cms.copyDir, 0o555)
  try {
    await expect(writeCopy(cms.payload, cms.copyDir)).rejects.toThrow()
  } finally {
    await chmod(cms.copyDir, 0o755)
  }
  expect(await readFile(path.join(cms.copyDir, 'services.json'), 'utf8')).toBe(before)
  expect((await readdir(cms.copyDir)).filter((f) => !f.endsWith('.json'))).toEqual([])
})

it('Review focus: a failed read writes nothing', async () => {
  const before = await readFile(path.join(cms.copyDir, 'services.json'), 'utf8')
  const broken = { ...cms.payload, find: () => Promise.reject(new Error('lost the database')) } as unknown as typeof cms.payload
  await expect(writeCopy(broken, cms.copyDir)).rejects.toThrow('lost the database')
  expect(await readFile(path.join(cms.copyDir, 'services.json'), 'utf8')).toBe(before)
})

it('Review focus: an old copy missing a field still renders', async () => {
  await writeFile(path.join(cms.copyDir, 'home.json'), JSON.stringify({ updatedAt: '2026-01-01T00:00:00.000Z' }))
  const home = await readCopy<Home>('home', cms.copyDir)
  expect(() => homeSections(home, { posts: [], testimonials: [], blogWords: null })).not.toThrow()
})

describe('outside the website', () => {
  const sent: { url: string; secret: string | null }[] = []
  beforeEach(() => {
    sent.length = 0
    vi.stubEnv('REFRESH_SECRET', 'a-test-secret-for-refreshing-the-site')
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      sent.push({ url, secret: new Headers(init.headers).get('x-refresh-secret') })
      return new Response(null, { status: 204 })
    })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('REQ-068: a change made by a script asks the website to clear its cache', async () => {
    await cms.payload.create({ collection: 'services', data: { ...service('copy-script'), _status: 'published' } as never })
    await refreshed()
    expect(sent).toEqual([{ url: 'http://localhost:3000/site-refresh', secret: 'a-test-secret-for-refreshing-the-site' }])
  })
})

it('REQ-068: a failed copy write is marked, loudly, and the next good write clears the mark', async () => {
  const errors: unknown[] = []
  const broken = new Proxy(cms.payload, {
    get: (target, key) => (key === 'find' || key === 'findGlobal' ? () => Promise.reject(new Error('disk full')) : key === 'logger' ? { ...target.logger, error: (e: unknown) => errors.push(e) } : Reflect.get(target, key)),
  })
  expect(await saveCopy(broken, cms.copyDir)).toBe(false)
  expect(await copyFailed(cms.copyDir)).toBe(true)
  expect(errors).toHaveLength(1)
  expect(await saveCopy(cms.payload, cms.copyDir)).toBe(true)
  expect(await copyFailed(cms.copyDir)).toBe(false)
})

it('REQ-068: a write removes half-written files an earlier crash left behind, but not one being written now (#163)', async () => {
  const old = path.join(cms.copyDir, 'home.json.crashed.tmp')
  const fresh = path.join(cms.copyDir, 'about.json.writing.tmp')
  await writeFile(old, '{')
  await writeFile(fresh, '{')
  const tenMinutesAgo = new Date(Date.now() - 10 * 60_000)
  await utimes(old, tenMinutesAgo, tenMinutesAgo)
  await writeCopy(cms.payload, cms.copyDir)
  const files = await readdir(cms.copyDir)
  expect(files).not.toContain('home.json.crashed.tmp')
  expect(files).toContain('about.json.writing.tmp')
})
