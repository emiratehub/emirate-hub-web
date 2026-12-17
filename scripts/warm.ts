/**
 * `npm run warm -- <site address>` (REQ-070, ADR-0029 Q15): opens every address in the sitemap once, so
 * each ready-made page exists before a visitor asks for it. Run it after a release. Default site: SITE_URL.
 */
import { pathToFileURL } from 'node:url'

const unescape = (text: string) =>
  text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")

export const warm = async (siteUrl: string, fetcher: typeof fetch = fetch) => {
  const site = new URL(siteUrl)
  const res = await fetcher(new URL('/sitemap.xml', site).href)
  if (!res.ok) throw new Error(`The sitemap answered ${res.status}, so nothing was warmed.`)
  const addresses = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => {
    // The sitemap names the public address. Open the same page on the site we were given.
    const page = new URL(unescape(loc.trim()))
    return new URL(page.pathname + page.search, site).href
  })
  const result: { url: string; status: number }[] = []
  for (const url of addresses) {
    const page = await fetcher(url)
    await page.arrayBuffer()
    result.push({ url, status: page.status })
  }
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const site = process.argv[2] ?? process.env.SITE_URL
  if (!site) {
    console.error('Give the site address, for example: npm run warm -- http://localhost:3000')
    process.exit(1)
  }
  warm(site).then(
    (pages) => {
      const failed = pages.filter((p) => p.status >= 400)
      for (const p of pages) console.log(`${p.status} ${p.url}`)
      console.log(`Warmed ${pages.length - failed.length} of ${pages.length} pages.`)
      process.exit(failed.length ? 1 : 0)
    },
    (error: Error) => {
      console.error(error.message)
      process.exit(1)
    },
  )
}
