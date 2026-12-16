import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { previewPath, previewUrl } from '../../../src/cms/preview'
import { readGlobal } from '../../../src/web/read'
import { exitPreview, previewReader, safePath, startPreview } from '../../../src/web/preview'
import { type Cms, addStaff, startCms } from '../cms/helpers'

const user = { id: 'u1', collection: 'users', email: 'ed@example.com' } as never

it('REQ-007: each page and item previews at its own address on the website', () => {
  expect(previewPath('home', {})).toBe('/')
  expect(previewPath('about', {})).toBe('/about')
  expect(previewPath('services-page', {})).toBe('/services')
  expect(previewPath('blog-page', {})).toBe('/blog')
  expect(previewPath('services', { webName: 'banking', type: 'main' })).toBe('/services/banking')
  expect(previewPath('services', { webName: 'pro', type: 'additional' })).toBe('/services/pro')
  expect(previewPath('services', { webName: 'licence-deal', type: 'offer' })).toBe('/')
  expect(previewPath('posts', { webName: 'setting-up' })).toBe('/blog/setting-up')
  expect(previewPath('legal-pages', { webName: 'privacy-policy' })).toBe('/privacy-policy')
  expect(previewPath('testimonials', {})).toBe('/')
  expect(previewPath('header-footer', {})).toBe('/')
  expect(previewUrl('https://site.example', 'posts', { webName: 'a b' })).toBe('https://site.example/preview?path=%2Fblog%2Fa%20b')
})

it('REQ-007: an item without a web name yet previews the home page, not a broken address', () => {
  expect(previewPath('posts', {})).toBe('/')
  expect(previewPath('legal-pages', { webName: '' })).toBe('/')
})

it('REQ-007: preview only goes to a page on this website', () => {
  expect(safePath('/blog/setting-up?x=1#top')).toBe('/blog/setting-up?x=1#top')
  expect(safePath('/')).toBe('/')
  for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', 'blog', '', null, '/%2F%2Fevil.example'])
    expect(safePath(bad), String(bad)).toBeNull()
})

it('REQ-007: drafts are read only in draft mode and only for a signed-in editor', () => {
  expect(previewReader({ isEnabled: false, user })).toEqual({})
  expect(previewReader({ isEnabled: true, user: null })).toEqual({})
  expect(previewReader({ isEnabled: true, user })).toEqual({ draft: true, user })
})

describe('the /preview address', () => {
  const run = async (path: string | null, signedIn: boolean) => {
    const enable = vi.fn()
    const url = `http://site.example/preview${path === null ? '' : `?path=${encodeURIComponent(path)}`}`
    const response = await startPreview(new Request(url), { enable, signedIn: async () => signedIn })
    return { enable, response }
  }

  it('REQ-007: signed in, it turns on draft mode and opens the page', async () => {
    const { enable, response } = await run('/blog/setting-up', true)
    expect(enable).toHaveBeenCalledOnce()
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://site.example/blog/setting-up')
  })

  it('REQ-007: not signed in, it opens the published page and sets no draft cookie', async () => {
    const { enable, response } = await run('/blog/setting-up', false)
    expect(enable).not.toHaveBeenCalled()
    expect(response.headers.get('location')).toBe('http://site.example/blog/setting-up')
  })

  it('REQ-007: an address on another site is refused', async () => {
    for (const path of ['https://evil.example', '//evil.example', null]) {
      const { enable, response } = await run(path, true)
      expect(enable).not.toHaveBeenCalled()
      expect(response.status).toBe(400)
    }
  })

  it('REQ-007: leaving preview turns draft mode off and stays on this website', async () => {
    const disable = vi.fn()
    const back = await exitPreview(new Request('http://site.example/preview/exit?path=%2Fabout'), { disable })
    expect(disable).toHaveBeenCalledOnce()
    expect(back.headers.get('location')).toBe('http://site.example/about')
    const elsewhere = await exitPreview(new Request('http://site.example/preview/exit?path=https%3A%2F%2Fevil.example'), { disable })
    expect(elsewhere.headers.get('location')).toBe('http://site.example/')
  })
})

describe('with database', () => {
  let cms: Cms
  beforeAll(async () => {
    cms = await startCms()
    await addStaff(cms)
    await cms.payload.updateGlobal({ slug: 'about', data: { hero: { shown: false }, seo: { title: 'Published title' }, vision: { shown: false }, location: { shown: false }, _status: 'published' } as never })
    await cms.payload.updateGlobal({ slug: 'about', data: { hero: { shown: false }, seo: { title: 'Draft title' }, vision: { shown: false }, location: { shown: false }, _status: 'draft' } as never, draft: true })
  })
  afterAll(() => cms?.stop())

  it('REQ-007: a signed-in editor previewing sees the draft, while visitors still see the published page', async () => {
    const { docs } = await cms.payload.find({ collection: 'users', where: { email: { equals: 'ed@example.com' } } })
    const editor = { ...docs[0], collection: 'users' } as never
    expect((await readGlobal(cms.payload, 'about'))?.seo?.title).toBe('Published title')
    expect((await readGlobal(cms.payload, 'about', previewReader({ isEnabled: true, user: editor })))?.seo?.title).toBe('Draft title')
    expect((await readGlobal(cms.payload, 'about', previewReader({ isEnabled: true, user: null })))?.seo?.title).toBe('Published title')
  })
})
