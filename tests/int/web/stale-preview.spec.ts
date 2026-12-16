import { NextRequest } from 'next/server'
import { expect, it } from 'vitest'

import { config, proxy } from '../../../proxy'

const visit = (cookie: string) => proxy(new NextRequest('http://localhost:3000/about', { headers: { cookie } }))

it('REQ-007: a preview cookie left behind after signing out is dropped, so the visitor gets the kept published copy', () => {
  const res = visit('__prerender_bypass=abc; eh-consent=yes')
  const dropped = res.cookies.get('__prerender_bypass')
  expect(dropped?.value).toBe('')
  expect(res.headers.get('x-middleware-request-cookie') ?? '').not.toContain('__prerender_bypass')
  expect(res.headers.get('x-middleware-request-cookie')).toContain('eh-consent=yes')
})

it('REQ-007: the proxy only runs when there is a preview cookie and no Payload sign-in', () => {
  expect(config.matcher).toEqual([
    expect.objectContaining({
      has: [{ type: 'cookie', key: '__prerender_bypass' }],
      missing: [{ type: 'cookie', key: 'payload-token' }],
    }),
  ])
})

it('REQ-007: someone signed in to Payload keeps their preview', () => {
  const res = visit('__prerender_bypass=abc; payload-token=t')
  expect(res.cookies.get('__prerender_bypass')).toBeUndefined()
  expect(res.headers.get('x-middleware-request-cookie')).toBeNull()
})
