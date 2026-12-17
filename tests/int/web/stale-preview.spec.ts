import { NextRequest } from 'next/server'
import { expect, it } from 'vitest'

import { config, proxy } from '../../../proxy'

const visit = (cookie: string) => proxy(new NextRequest('http://localhost:3000/about', { headers: { cookie } }))

it('REQ-007: a preview cookie left behind after signing out is dropped, so the visitor gets the kept published copy', async () => {
  const res = await visit('__prerender_bypass=abc; eh-consent=yes')
  const dropped = res.cookies.get('__prerender_bypass')
  expect(dropped?.value).toBe('')
  expect(res.headers.get('x-middleware-request-cookie') ?? '').not.toContain('__prerender_bypass')
  expect(res.headers.get('x-middleware-request-cookie')).toContain('eh-consent=yes')
})

it('REQ-007: the proxy runs on website addresses only, never the admin, the API or pictures', () => {
  // REQ-080: it also follows the redirects list, so it sees every website address.
  const [pattern] = config.matcher
  const runsOn = (address: string) => new RegExp(`^${pattern}$`).test(address)
  expect(['/', '/about', '/services/visas', '/old-page'].every(runsOn)).toBe(true)
  expect(['/admin', '/admin/login', '/api/posts', '/_next/static/x.js', '/pictures/a.jpg'].some(runsOn)).toBe(false)
})

it('REQ-007: someone signed in to Payload keeps their preview', async () => {
  const res = await visit('__prerender_bypass=abc; payload-token=t')
  expect(res.cookies.get('__prerender_bypass')).toBeUndefined()
  expect(res.headers.get('x-middleware-request-cookie')).toBeNull()
})

it('REQ-007: without a preview cookie, the request passes untouched', async () => {
  const res = await visit('eh-consent=yes')
  expect(res.headers.get('x-middleware-request-cookie')).toBeNull()
  expect(res.headers.get('set-cookie')).toBeNull()
})
