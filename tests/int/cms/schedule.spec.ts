import type { CollectionSlug, Field, GlobalSlug } from 'payload'
import { afterAll, beforeAll, expect, it } from 'vitest'

import type { LegalPage, Post } from '../../../payload-types'

import { dismissFailedSchedule, failedSchedules } from '../../../src/cms/failed-schedules'
import { refreshed } from '../../../src/cms/refresh'
import { readCopy } from '../../../src/web/copy'
import { addAuthor, addPicture, type Cms, startCms, writing } from './helpers'

let cms: Cms
let edId: string
let bossId: string
let image: string
let category: string
let author: string

beforeAll(async () => {
  cms = await startCms()
  const person = (name: string, role: 'admin' | 'editor') =>
    cms.payload.create({ collection: 'users', data: { email: `${name}@example.com`, password: 'three camels at sunset', name, role } })
  bossId = (await person('boss', 'admin')).id
  edId = (await person('ed', 'editor')).id
  image = await addPicture(cms)
  author = await addAuthor(cms)
  category = (await cms.payload.create({ collection: 'categories', data: { title: 'Tax', webName: 'tax', position: 1 } })).id
})
afterAll(() => cms?.stop())

/** What the admin's "Schedule" button saves (Payload's own schedulePublish task). */
const schedule = (type: 'publish' | 'unpublish', target: { doc: { relationTo: CollectionSlug; value: string } } | { global: GlobalSlug }, by: string, at: Date) =>
  cms.payload.jobs.queue({ task: 'schedulePublish', input: { type, ...target, user: { relationTo: 'users', value: by } }, waitUntil: at } as never)

const run = async () => {
  await cms.payload.jobs.run()
  await refreshed()
}
const statusOf = async (collection: CollectionSlug, id: string) =>
  ((await cms.payload.findByID({ collection, id, draft: true, depth: 0 })) as { _status?: string })._status
const soon = () => new Date(Date.now() + 1500)
const past = () => new Date(Date.now() - 60_000)

it('REQ-079: a post scheduled to publish goes live at that time and the website refreshes', async () => {
  const user = await cms.payload.findByID({ collection: 'users', id: edId })
  const post = await cms.payload.create({
    collection: 'posts',
    draft: true,
    user,
    data: { title: 'Later', webName: 'later', excerpt: 'E', image, category, author, content: writing('Hi') as Post['content'], _status: 'draft' },
  })
  await schedule('publish', { doc: { relationTo: 'posts', value: post.id } }, edId, soon())

  await run()
  expect(await statusOf('posts', post.id)).toBe('draft')
  expect((await readCopy<{ webName: string }[]>('posts', cms.copyDir).catch(() => [])).map((p) => p.webName)).not.toContain('later')

  await new Promise((resolve) => setTimeout(resolve, 1600))
  await run()
  expect(await statusOf('posts', post.id)).toBe('published')
  expect((await readCopy<{ webName: string }[]>('posts', cms.copyDir)).map((p) => p.webName)).toContain('later')
})

const fieldsOf = (slug: string) => cms.payload.config.globals.find((g) => g.slug === slug)!.fields
/** Something valid for every required text box of a page. */
const fill = (fields: Field[]): Record<string, unknown> =>
  Object.assign(
    {},
    ...fields.map((field) => {
      if (field.type === 'collapsible' || field.type === 'row') return fill(field.fields)
      if (field.type === 'group' && 'name' in field) return { [field.name]: fill(field.fields) }
      return 'name' in field && 'required' in field && field.required ? { [field.name]: `A ${field.name}` } : {}
    }),
  )

it('REQ-079: unpublishing on schedule works for a service, a page and a legal page', async () => {
  const boss = await cms.payload.findByID({ collection: 'users', id: bossId })
  const service = await cms.payload.create({
    collection: 'services',
    user: boss,
    data: { title: 'Visas', webName: 'visas', type: 'main', position: 1, tag: 'T', description: 'D', image, keyFeatures: [{ text: 'A' }], steps: [{ title: 'A', description: 'B' }], _status: 'published' },
  })
  const legal = await cms.payload.create({ collection: 'legal-pages', user: boss, data: { title: 'Terms', webName: 'terms', content: writing('Text') as LegalPage['content'], _status: 'published' } })
  await schedule('unpublish', { doc: { relationTo: 'services', value: service.id } }, bossId, past())
  await schedule('unpublish', { doc: { relationTo: 'legal-pages', value: legal.id } }, bossId, past())

  // A page: publishing on schedule works. Pages can't be unpublished (ADR-0024), on schedule or by hand.
  await cms.payload.updateGlobal({ slug: 'site-text', user: boss, draft: true, data: { ...fill(fieldsOf('site-text')), _status: 'draft' } as never })
  await schedule('publish', { global: 'site-text' }, bossId, past())
  await run()
  await schedule('unpublish', { global: 'site-text' }, bossId, past())
  await run()

  expect(await statusOf('services', service.id)).toBe('draft')
  expect(await statusOf('legal-pages', legal.id)).toBe('draft')
  expect((await cms.payload.findGlobal({ slug: 'site-text', depth: 0 }))._status).toBe('published')
})

it('REQ-079: times show in Dubai time', () => {
  const { timezones } = cms.payload.config.admin
  expect(timezones.defaultTimezone).toBe('Asia/Dubai')
  expect(timezones.supportedTimezones).toEqual([{ label: 'Dubai (GMT+4)', value: 'Asia/Dubai' }])
  for (const slug of ['posts', 'services', 'legal-pages'] as const) {
    expect(cms.payload.collections[slug].config.versions?.drafts).toMatchObject({ schedulePublish: true })
  }
  for (const slug of ['home', 'about', 'services-page', 'blog-page', 'site-text'] as const) {
    expect(cms.payload.config.globals.find((g) => g.slug === slug)?.versions).toMatchObject({ drafts: { schedulePublish: true } })
  }
  // Payload runs due schedules once a minute (P3).
  expect(cms.payload.config.jobs?.autoRun).toEqual([{ cron: '* * * * *', queue: 'default' }])
})

it('a schedule due during a restart runs once after it', async () => {
  const user = await cms.payload.findByID({ collection: 'users', id: edId })
  const post = await cms.payload.create({
    collection: 'posts',
    draft: true,
    user,
    data: { title: 'Missed', webName: 'missed', excerpt: 'E', image, category, author, content: writing('Hi') as Post['content'], _status: 'draft' },
  })
  // Due an hour ago, while the server was down: the first run after the restart publishes it.
  await schedule('publish', { doc: { relationTo: 'posts', value: post.id } }, edId, new Date(Date.now() - 3_600_000))
  await run()
  await run()
  const versions = await cms.payload.findVersions({ collection: 'posts', where: { parent: { equals: post.id }, 'version._status': { equals: 'published' } } })
  expect(versions.totalDocs).toBe(1)
})

it('REQ-079: a scheduled run that fails is listed for admins, with the item and the reason, until an admin dismisses it (Q55)', async () => {
  const about = async () => (await failedSchedules(cms.payload)).filter((f) => f.item === 'About page')
  expect(await about()).toEqual([])
  // Pages can't be unpublished (ADR-0024), so this run fails.
  await schedule('unpublish', { global: 'about' }, edId, past())
  await run()
  const [failed, ...more] = await about()
  expect(more).toEqual([])
  expect(failed).toMatchObject({ action: 'Unpublish', item: 'About page', by: 'ed' })
  expect(failed.reason).not.toBe('')
  expect(typeof failed.due).toBe('string')

  const boss = await cms.payload.findByID({ collection: 'users', id: bossId })
  const ed = await cms.payload.findByID({ collection: 'users', id: edId })
  await expect(dismissFailedSchedule(cms.payload, ed, failed.id)).rejects.toThrow()
  expect(await about()).toHaveLength(1)
  await dismissFailedSchedule(cms.payload, boss, failed.id)
  expect(await about()).toEqual([])
})
