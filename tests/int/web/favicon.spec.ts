import { beforeEach, expect, it, vi } from 'vitest'

const settings = vi.hoisted(() => ({ brand: null as unknown }))
vi.mock('../../../src/web/content', () => ({ getSettings: async () => settings }))

const { GET } = await import('../../../app/favicon.ico/route')

beforeEach(() => {
  settings.brand = null
})

it('REQ-077: /favicon.ico sends visitors on to the icon set in Brand', async () => {
  settings.brand = { icon: { url: '/api/media/file/icon-1.png', filename: 'icon-1.png', mimeType: 'image/png', width: 512, height: 512 } }
  const res = await GET()
  expect(res.status).toBe(307)
  const to = res.headers.get('location')!
  expect(to.startsWith('/')).toBe(true) // Stays on the address the visitor used.
  expect(to).toContain('icon-1')
})

it('REQ-077: /favicon.ico is not found while Brand has no icon', async () => {
  expect((await GET()).status).toBe(404)
})
