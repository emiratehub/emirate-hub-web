import { NextRequest } from 'next/server'
import { expect, it } from 'vitest'

import { proxy } from '../../../proxy'
import { isWebName } from '../../../src/web/known'

const rewriteFor = async (address: string) =>
  (await proxy(new NextRequest(`https://example.test${address}`))).headers.get('x-middleware-rewrite')

it('REQ-070: a made-up service or post address reaches its page, which shows the 404 page (#303)', async () => {
  // A rewrite to one shared 404 address answered 500 behind nginx, so the proxy no longer rewrites.
  for (const address of ['/services/made-up', '/blog/made-up', '/services/%zz', '/blog/%E0%A4%A', '/services/visas', '/about']) {
    expect(await rewriteFor(address)).toBeNull()
  }
})

it('REQ-070: only plain web names can name a page', () => {
  expect(isWebName('visa-services')).toBe(true)
  expect(isWebName('Not A Name')).toBe(false)
  expect(isWebName('-')).toBe(false)
  expect(isWebName('a'.repeat(61))).toBe(false)
})
