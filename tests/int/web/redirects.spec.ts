import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { NextRequest } from 'next/server'
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { config, proxy } from '../../../proxy'
import { refreshed } from '../../../src/cms/refresh'
import { readCopy } from '../../../src/web/copy'
import { addAuthor, addPicture, addStaff, type Cms, startCms, writing } from '../cms/helpers'

const visit = (address: string) => proxy(new NextRequest(`https://example.test${address}`))
const where = (response: Response) => [response.status, response.headers.get('location')]

describe('the website follows the redirects list', () => {
  let dir: string
  const before = process.env.CONTENT_COPY_DIR
  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'redirects-'))
    process.env.CONTENT_COPY_DIR = dir
  })
  afterAll(async () => {
    process.env.CONTENT_COPY_DIR = before
    await rm(dir, { recursive: true, force: true })
  })
  const save = (list: object[]) => writeFile(path.join(dir, 'redirects.json'), JSON.stringify(list))

  it('REQ-080: a listed address redirects, permanent or temporary', async () => {
    await save([
      { from: '/old-offer', to: '/services/banking', permanent: true },
      { from: '/summer', to: 'https://example.org/sale', permanent: false },
    ])
    expect(where(await visit('/old-offer'))).toEqual([308, 'https://example.test/services/banking'])
    expect(where(await visit('/old-offer/'))).toEqual([308, 'https://example.test/services/banking'])
    // #163: the query string, such as utm_ tags, goes along.
    expect(where(await visit('/summer?utm_source=ad'))).toEqual([307, 'https://example.org/sale?utm_source=ad'])
    expect(where(await visit('/old-offer?utm_source=ad&x=1'))).toEqual([308, 'https://example.test/services/banking?utm_source=ad&x=1'])
    expect((await visit('/about')).headers.get('location')).toBeNull()

    // A change to the list shows at once, without a restart.
    await new Promise((resolve) => setTimeout(resolve, 20))
    await save([{ from: '/old-offer', to: '/services/visas', permanent: true }])
    expect(where(await visit('/old-offer'))).toEqual([308, 'https://example.test/services/visas'])
    expect((await visit('/summer')).headers.get('location')).toBeNull()
  })

  it('REQ-080: redirects work with the database down', async () => {
    // The proxy reads only the saved copy: no Payload is running in this test.
    await save([{ from: '/gone', to: '/', permanent: true }])
    expect(where(await visit('/gone'))).toEqual([308, 'https://example.test/'])
    await rm(path.join(dir, 'redirects.json'))
    expect((await visit('/gone')).headers.get('location')).toBeNull()
  })
})

describe('the redirects list in Payload', () => {
  let cms: Cms
  let boss: Awaited<ReturnType<typeof addStaff>>['boss']
  let ed: typeof boss
  beforeAll(async () => {
    cms = await startCms()
    ;({ boss, ed } = await addStaff(cms))
  })
  afterAll(() => cms?.stop())

  const list = async () =>
    (await cms.payload.find({ collection: 'redirects', sort: 'from', limit: 0, pagination: false })).docs.map((r) => [r.from, r.to, r.permanent])

  it('REQ-080: editors can\'t see or change redirects', async () => {
    const made = await boss('POST', '/redirects', { from: '/promo', to: '/services', permanent: false })
    expect(made.status).toBe(201)
    expect((await ed('GET', '/redirects')).status).toBe(403)
    expect((await ed('POST', '/redirects', { from: '/x', to: '/' })).status).toBe(403)
    expect((await ed('PATCH', `/redirects/${made.body.doc.id}`, { to: '/' })).status).toBe(403)
    expect((await cms.call('GET', '/redirects')).status).toBe(403)
    // A wrong address is refused.
    expect((await boss('POST', '/redirects', { from: 'promo', to: 'javascript:alert(1)' })).status).toBe(400)
    await refreshed()
    expect(await readCopy('redirects', cms.copyDir)).toEqual([{ from: '/promo', to: '/services', permanent: false }])
    await boss('DELETE', `/redirects/${made.body.doc.id}`)
  })

  it('REQ-080: a redirect that would make a loop is refused, however long the loop', async () => {
    const a = await boss('POST', '/redirects', { from: '/a', to: '/b' })
    expect(a.status).toBe(201)
    expect((await boss('POST', '/redirects', { from: '/b', to: '/a' })).status).toBe(400)
    const b = await boss('POST', '/redirects', { from: '/b', to: '/c' })
    expect(b.status).toBe(201)
    expect((await boss('POST', '/redirects', { from: '/c', to: '/a' })).status).toBe(400)
    // Changing a redirect is checked too.
    const c = await boss('POST', '/redirects', { from: '/c', to: '/d' })
    expect((await boss('PATCH', `/redirects/${c.body.doc.id}`, { to: '/a' })).status).toBe(400)
    // Pointing at a full address, or along the chain without closing it, is fine.
    expect((await boss('PATCH', `/redirects/${c.body.doc.id}`, { to: 'https://example.org/a' })).status).toBe(200)
    for (const made of [a, b, c]) await boss('DELETE', `/redirects/${made.body.doc.id}`)
  })

  it('REQ-080: changing a web name adds a redirect, with no chains', async () => {
    const image = await addPicture(cms)
    const category = (await boss('POST', '/categories', { title: 'Tax', position: 1 })).body.doc.id
    const author = await addAuthor(cms)
    const post = (await ed('POST', '/posts', { title: 'Guide', webName: 'guide', excerpt: 'E', image, category, author, content: writing('Hi'), _status: 'published' })).body.doc.id
    await boss('POST', '/redirects', { from: '/old-guide', to: '/blog/guide' })

    // A renamed draft adds nothing until it is published.
    await ed('PATCH', `/posts/${post}?draft=true`, { webName: 'tax-guide', _status: 'draft' })
    expect(await list()).toEqual([['/old-guide', '/blog/guide', true]])

    await ed('PATCH', `/posts/${post}`, { webName: 'tax-guide', _status: 'published' })
    expect(await list()).toEqual([['/blog/guide', '/blog/tax-guide', true], ['/old-guide', '/blog/tax-guide', true]])

    // Back to the first name: no loop, and nothing points at the old address.
    await ed('PATCH', `/posts/${post}`, { webName: 'guide', _status: 'published' })
    expect(await list()).toEqual([['/blog/tax-guide', '/blog/guide', true], ['/old-guide', '/blog/guide', true]])

    // A service too.
    const service = (await boss('POST', '/services', {
      ...{ title: 'Visas', webName: 'visas', type: 'main', position: 1, tag: 'T', description: 'D', image },
      ...{ keyFeatures: [{ text: 'A' }], steps: [{ title: 'A', description: 'B' }], _status: 'published' },
    })).body.doc.id
    await boss('PATCH', `/services/${service}`, { webName: 'visa-services', _status: 'published' })
    expect(await list()).toContainEqual(['/services/visas', '/services/visa-services', true])
  })

  it('REQ-080: publishing a service or post removes a redirect from its own address, so the page wins (Q54)', async () => {
    const image = await addPicture(cms)
    await boss('POST', '/redirects', { from: '/services/new-offer', to: '/about' })
    await boss('POST', '/redirects', { from: '/services/other', to: '/about' })
    const fields = { title: 'New offer', webName: 'new-offer', type: 'main', position: 2, tag: 'T', description: 'D', image, keyFeatures: [{ text: 'A' }], steps: [{ title: 'A', description: 'B' }] }
    // A draft leaves the redirect: visitors can't see the page yet.
    const draft = (await boss('POST', '/services?draft=true', { ...fields, _status: 'draft' })).body.doc.id
    expect((await list()).map(([from]) => from)).toContain('/services/new-offer')
    await boss('PATCH', `/services/${draft}`, { _status: 'published' })
    const left = (await list()).map(([from]) => from)
    expect(left).not.toContain('/services/new-offer')
    expect(left).toContain('/services/other')
  })
})

it('REQ-080: the proxy runs on every website address, and never on the admin, the API, Next\'s files or pictures', () => {
  const runsOn = (url: string) => unstable_doesMiddlewareMatch({ config, url })
  for (const url of ['/', '/old-page', '/apixyz', '/administration', '/pictures-guide', '/_nextish', '/services/visas']) expect(runsOn(url), url).toBe(true)
  for (const url of ['/api', '/api/users', '/admin', '/admin/collections', '/_next/static/a.js', '/pictures/a.jpg', '/favicon.ico']) expect(runsOn(url), url).toBe(false)
})

it('REQ-080: the proxy runs on every website address, and never on the admin, the API, Next\'s files or pictures', () => {
  const runsOn = (url: string) => unstable_doesMiddlewareMatch({ config, url })
  for (const url of ['/', '/old-page', '/apixyz', '/administration', '/pictures-guide', '/_nextish', '/services/visas']) expect(runsOn(url), url).toBe(true)
  for (const url of ['/api', '/api/users', '/admin', '/admin/collections', '/_next/static/a.js', '/pictures/a.jpg', '/favicon.ico']) expect(runsOn(url), url).toBe(false)
})
