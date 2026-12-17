import { readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

import { warm } from '../../../scripts/warm'

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>https://emiratehub.ae</loc></url>
<url><loc>https://emiratehub.ae/services/banking</loc></url>
<url><loc>https://emiratehub.ae/blog/a-guide?x=1&amp;y=2</loc></url>
</urlset>`

it('REQ-070: warm opens every sitemap address once, on the site it is given', async () => {
  const asked: string[] = []
  const fetcher = async (url: string | URL | Request) => {
    const address = String(url)
    asked.push(address)
    if (address.endsWith('/sitemap.xml')) return new Response(SITEMAP)
    return new Response('ok', { status: address.includes('banking') ? 500 : 200 })
  }
  const result = await warm('http://localhost:3020', fetcher as typeof fetch)
  expect(asked).toEqual([
    'http://localhost:3020/sitemap.xml',
    'http://localhost:3020/',
    'http://localhost:3020/services/banking',
    'http://localhost:3020/blog/a-guide?x=1&y=2',
  ])
  expect(result).toEqual([
    { url: 'http://localhost:3020/', status: 200 },
    { url: 'http://localhost:3020/services/banking', status: 500 },
    { url: 'http://localhost:3020/blog/a-guide?x=1&y=2', status: 200 },
  ])
})

it('REQ-070: warm stops with a clear message when there is no sitemap', async () => {
  const fetcher = async () => new Response('nope', { status: 404 })
  await expect(warm('http://localhost:3020', fetcher as typeof fetch)).rejects.toThrow(/sitemap.*404/)
})

it('REQ-070: the site layout reads nothing about the visitor, so pages can be made in advance', () => {
  const layout = readFileSync('app/(site)/layout.tsx', 'utf8')
  expect(layout).not.toMatch(/force-dynamic|connection\(\)|cookies\(\)/)
  expect(readFileSync('app/sitemap.ts', 'utf8')).not.toMatch(/connection\(\)/)
})
