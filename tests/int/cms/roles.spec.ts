import { randomUUID } from 'node:crypto'

import type { CollectionSlug, GlobalSlug } from 'payload'
import { afterAll, beforeAll, expect, it } from 'vitest'

import { addPicture, addStaff, type Cms, startCms, writing } from './helpers'

/**
 * ADR-0013 and ADR-0024: who can do what. S is a stranger, E an editor, A an admin.
 * A list or page that's missing here fails the test, so nothing is added without deciding this.
 */
const LISTS = {
  //                 add   see    draft versions change publish unpublish bin   delete
  services:        ['EA', 'SEA', 'EA', 'EA',    'EA',  'EA',   'A',      'A',  'A'],
  posts:           ['EA', 'SEA', 'EA', 'EA',    'EA',  'EA',   'EA',     'EA', 'A'],
  testimonials:    ['EA', 'SEA', 'EA', 'EA',    'EA',  'EA',   'EA',     'EA', 'A'],
  'legal-pages':   ['A',  'SEA', 'EA', 'EA',    'EA',  'EA',   'A',      'A',  'A'],
  categories:      ['EA', 'SEA', null, 'EA',    'EA',  null,   null,     'EA', 'A'],
  authors:         ['EA', 'SEA', null, 'EA',    'EA',  null,   null,     'EA', 'A'],
  media:           ['EA', 'EA',  null, null,    'EA',  null,   null,     'EA', 'A'],
  'lead-statuses': ['A',  'A',   null, 'A',     'A',   null,   null,     null, ''],
  users:           ['A',  'A',   null, null,    'A',   null,   null,     null, 'A'],
  redirects:       ['A',  'A',   null, null,    'A',   null,   null,     null, 'A'],
  'action-log':    ['',   'A',   null, null,    '',    null,   null,     null, ''],
  'import-records': ['',  'A',   null, null,    '',    null,   null,     null, ''],
} as const
const DO = ['add', 'see', 'see a draft of', 'see versions of', 'change', 'publish', 'unpublish', 'bin', 'delete'] as const

const PAGES = {
  //                   see    draft versions change
  home:              ['SEA', 'EA', 'EA', 'EA'],
  about:             ['SEA', 'EA', 'EA', 'EA'],
  'services-page':   ['SEA', 'EA', 'EA', 'EA'],
  'blog-page':       ['SEA', 'EA', 'EA', 'EA'],
  'site-text':       ['SEA', 'EA', 'EA', 'EA'],
  'company-details': ['SEA', null, 'A', 'A'],
  'header-footer':   ['SEA', null, 'A', 'A'],
  brand:             ['SEA', null, 'A', 'A'],
  'search-tracking': ['A',   null, 'A', 'A'],
} as const

type List = keyof typeof LISTS
type Call = Cms['call']

let cms: Cms
let people: Record<'S' | 'E' | 'A', Call>
let image: string
let category: string
let author: string

const data = (list: List): Record<string, unknown> => {
  const name = `Item ${randomUUID()}`
  const lists: Record<List, object> = {
    services: {
      ...{ title: name, type: 'main', position: 1, tag: 'T', description: 'D', image, timeline: '1 day' },
      ...{ authority: 'X', keyFeatures: [{ text: 'A' }], steps: [{ title: 'A', description: 'B' }] },
    },
    posts: { title: name, excerpt: 'E', image, content: writing('Hi'), category, author },
    testimonials: { name, quote: 'Good', rating: '5', position: 1 },
    'legal-pages': { title: name, content: writing('Text') },
    categories: { title: name, position: 1 },
    authors: { name },
    redirects: { from: `/${randomUUID()}`, to: '/' },
    media: { alt: name },
    'lead-statuses': { title: name, position: 1, outcome: 'none' },
    users: { name, email: `${randomUUID()}@example.com`, password: 'nine quiet lanterns', role: 'editor' },
    'action-log': { action: 'changed', person: 'Sam', area: 'Posts', expiresAt: new Date().toISOString() },
    'import-records': { source: name, list: 'posts', itemId: 'x', fingerprint: 'x', importedAt: new Date().toISOString() },
  }
  return lists[list] as Record<string, unknown>
}

/** A new item, made by the app itself, so no rule gets in the way. */
const make = async (list: List, status: 'draft' | 'published' = 'published') => {
  if (list === 'media') return addPicture(cms)
  if (list === 'action-log' || list === 'import-records') {
    return String((await cms.payload.db.create({ collection: list, data: data(list) })).id)
  }
  const item = { ...data(list), ...(LISTS[list][2] !== null && { _status: status }) }
  return String((await cms.payload.create({ collection: list as CollectionSlug, data: item as never })).id)
}

const attempts: Record<(typeof DO)[number], (call: Call, list: List) => Promise<{ status: number }>> = {
  add: async (call, list) => {
    if (list !== 'media') return call('POST', `/${list}`, data(list))
    const form = new FormData()
    const { filename } = await cms.payload.findByID({ collection: 'media', id: image })
    const file = await cms.request(`/api/media/file/${filename}`)
    form.set('file', new File([await file.arrayBuffer()], 'a.png', { type: 'image/png' }))
    form.set('_payload', JSON.stringify(data(list)))
    return call('POST', '/media', form)
  },
  see: async (call, list) => call('GET', `/${list}/${await make(list)}`),
  'see a draft of': async (call, list) => call('GET', `/${list}/${await make(list, 'draft')}?draft=true`),
  'see versions of': (call, list) => call('GET', `/${list}/versions`),
  change: async (call, list) => call('PATCH', `/${list}/${await make(list)}`, { position: 2, name: 'New' }),
  publish: async (call, list) => call('PATCH', `/${list}/${await make(list, 'draft')}`, { _status: 'published' }),
  unpublish: async (call, list) => call('PATCH', `/${list}/${await make(list)}`, { _status: 'draft' }),
  bin: async (call, list) =>
    call('PATCH', `/${list}/${await make(list)}`, { deletedAt: new Date().toISOString() }),
  delete: async (call, list) => call('DELETE', `/${list}/${await make(list)}`),
}

/** Says who can, such as `EA`. A refusal must be 403 or 404, so a mistake in the test isn't taken for one. */
const whoCan = async (what: string, attempt: (call: Call) => Promise<{ status: number; body?: unknown }>) => {
  let who = ''
  for (const [person, call] of Object.entries(people)) {
    const { body, status } = await attempt(call)
    if (status < 300) who += person
    else expect([403, 404], `${person} ${what}: ${JSON.stringify(body)}`).toContain(status)
  }
  return who
}

beforeAll(async () => {
  cms = await startCms()
  const { boss, ed } = await addStaff(cms)
  people = { S: cms.call, E: ed, A: boss }
  image = await addPicture(cms)
  category = await make('categories')
  author = await make('authors')
  await make('lead-statuses') // The first one becomes the default, which has rules of its own.
})
afterAll(() => cms?.stop())

// Payload's own lists, and the Claude connector's sign-in and problem lists, whose access `mcp-connector.spec.ts` proves (ADR-0031).
const ours = (entity: { slug: string }) => !['payload-', 'oauth-', 'mcp-'].some((prefix) => entity.slug.startsWith(prefix))

it('every list and page is in the table', () => {
  const { collections, globals } = cms.payload.config
  expect(Object.keys(LISTS).sort()).toEqual(collections.filter(ours).map((c) => c.slug).sort())
  expect(Object.keys(PAGES).sort()).toEqual(globals.map((g) => g.slug).sort())
})

const checkList = async (list: List) => {
  for (const [n, action] of DO.entries()) {
    const expected = LISTS[list][n]
    if (expected === null) continue
    const what = `${action} ${list}`
    expect(`${what}: ${await whoCan(what, (call) => attempts[action](call, list))}`).toBe(`${what}: ${expected}`)
  }
}

it('REQ-002: editors can work on content, and only admins can do the rest', async () => {
  for (const list of ['posts', 'testimonials', 'categories', 'media', 'legal-pages'] as const) await checkList(list)
  // REQ-082 (ADR-0029 Q50): editors and admins manage the Authors list.
  await checkList('authors')
}, 60_000)

it('REQ-004: only admins can unpublish, bin or delete a service', () => checkList('services'), 60_000)

it('REQ-003: only admins can manage accounts and lead statuses, and read the action log', async () => {
  for (const list of ['users', 'lead-statuses', 'action-log', 'import-records', 'redirects'] as const) await checkList(list)
}, 60_000)

it('REQ-003: editors can change pages, but not settings', async () => {
  for (const [page, [see, draft, versions, change]] of Object.entries(PAGES)) {
    const url = `/globals/${page}`
    if (draft) {
      await cms.payload.updateGlobal({ slug: page as GlobalSlug, data: { _status: 'draft' } as never, draft: true })
      const { body } = await people.S('GET', `${url}?draft=true`)
      expect(body._status, page).not.toBe('draft')
      // No `_status: published` here: an empty page can't be published, and `pages.spec.ts` covers it.
      const save = (call: Call) => call('POST', `${url}?draft=true`, { _status: 'draft' })
      expect(await whoCan(`change ${page}`, save), page).toBe(change)
    } else {
      // An admin gets 400, because the page is still empty. That's past the access check.
      const save = async (call: Call) => {
        const { status } = await call('POST', url, {})
        return { status: status === 400 ? 200 : status }
      }
      expect(await whoCan(`change ${page}`, save), page).toBe(change)
    }
    expect(await whoCan(`see ${page}`, (call) => call('GET', url)), page).toBe(see)
    expect(await whoCan(`versions of ${page}`, (call) => call('GET', `${url}/versions`)), page).toBe(versions)
  }
})

it("strangers can't reach any of Payload's own lists", async () => {
  const own = cms.payload.config.collections.filter((c) => !ours(c))
  expect(own.length).toBeGreaterThan(0)
  for (const { slug } of own) {
    for (const [method, path] of [['GET', ''], ['POST', ''], ['DELETE', '?where[id][exists]=true']]) {
      const { status } = await people.S(method, `/${slug}${path}`, method === 'POST' ? {} : undefined)
      expect([401, 403, 404, 501], `${method} ${slug}`).toContain(status)
    }
  }
})
