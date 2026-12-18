import { describe, expect, it } from 'vitest'

import nextConfig from '../../../next.config'
import live from '../../fixtures/live-metadata.json'
import { NOT_FOUND_METADATA, globalSeoFrom, pageMetadata, pageTitle, postMetadata, robotsFor, serviceMetadata, shortDescription, siteMetadata, sitemapFor } from '../../../src/web/seo'

const SITE = 'https://emiratehub.ae'
const page = (path: keyof typeof live.pages) => live.pages[path]

const settings = {
  company: {
    name: 'Emirate Hub', legalName: 'Emirate Hub Corporate Services', about: 'About us.', phone: '+971 50 943 2297', email: 'info@emiratehub.ae',
    address: { unit: 'Unit 2204', building: 'Iris Bay Tower', area: 'Business Bay, Dubai', country: 'AE' },
    social: [{ platform: 'linkedin', link: 'https://linkedin.com/company/x' }],
  },
  searchTracking: { siteName: 'Emirate Hub', defaultTitle: 'Emirate Hub | Default', defaultDescription: 'Default text.', titleEnding: 'Emirate Hub' },
} as never
const global = globalSeoFrom(settings, SITE)
const HUB = { ending: 'Emirate Hub' }

describe('one place for the company name (#174, Q60)', () => {
  it('REQ-075: an empty website name or title ending uses Company details → Name', () => {
    const empty = globalSeoFrom({ company: { name: 'Emirate Hub' }, searchTracking: { siteName: '', titleEnding: null } } as never, SITE)
    expect(empty).toMatchObject({ siteName: 'Emirate Hub', titleEnding: 'Emirate Hub' })
    const own = globalSeoFrom({ company: { name: 'Emirate Hub' }, searchTracking: { siteName: 'EH', titleEnding: 'EH Dubai' } } as never, SITE)
    expect(own).toMatchObject({ siteName: 'EH', titleEnding: 'EH Dubai' })
  })
})

describe('search titles (ADR-0026 W8)', () => {
  it('REQ-032: " | Emirate Hub" is added once, and the home page keeps its full title', () => {
    expect(pageTitle(page('/').title, { home: true })).toBe(page('/').title)
    expect(pageTitle('Corporate Services & Solutions | Emirate Hub Dubai', HUB)).toBe('Corporate Services & Solutions | Emirate Hub')
    expect(pageTitle('Banking', HUB)).toBe('Banking | Emirate Hub')
    expect(pageTitle('About Emirate Hub | Certified UAE Corporate Advisory & Setup', HUB)).toBe(page('/about').title)
    expect(pageTitle('Emirate Hub', HUB)).toBe('Emirate Hub')
  })

  it('REQ-032: no live title says the brand twice at the end once fixed, and fixing twice changes nothing', () => {
    for (const { title } of Object.values(live.pages)) {
      const fixed = pageTitle(title.replace(/ \| Emirate Hub$/, ''), HUB)
      expect(fixed, title).not.toMatch(/Emirate Hub[^|]*\| Emirate Hub$/)
      expect(pageTitle(fixed, HUB)).toBe(fixed)
    }
  })
})

describe('page search details', () => {
  it('REQ-032: a page uses its search details from Payload, with the share title and text', () => {
    const meta = pageMetadata(
      { title: 'About Emirate Hub | Certified UAE Corporate Advisory & Setup', description: page('/about').description, shareTitle: page('/about').shareTitle, shareDescription: page('/about').shareDescription },
      { path: '/about', title: 'About' },
      global,
    )
    expect(meta.title).toEqual({ absolute: page('/about').title })
    expect(meta.description).toBe(page('/about').description)
    expect(meta.alternates?.canonical).toBe(page('/about').canonical)
    expect(meta.openGraph?.title).toBe(page('/about').shareTitle)
    expect(meta.openGraph?.description).toBe(page('/about').shareDescription)
    expect(meta.robots).toMatchObject({ index: true, follow: true })
  })

  it('REQ-032: "hide from search engines" keeps the page out of search results', () => {
    const meta = pageMetadata({ title: 'Secret', hideFromSearch: true }, { path: '/x', title: 'x' }, global)
    expect(meta.robots).toMatchObject({ index: false, follow: false })
  })

  it('REQ-032: a service without its own search details keeps today\'s titles, text and share picture', () => {
    const meta = serviceMetadata(
      { title: 'Banking', webName: 'banking', description: page('/services/banking').description, image: { url: '/api/media/file/banking.avif', filename: 'banking.avif', alt: 'Bank' } } as never,
      global,
    )
    expect(meta.title).toEqual({ absolute: 'Banking | Emirate Hub' })
    // #201: today's text, cut at a word before 155 characters.
    expect(meta.description).toBe(shortDescription(page('/services/banking').description))
    expect(String(meta.description).length).toBeLessThanOrEqual(155)
    expect(meta.alternates?.canonical).toBe(page('/services/banking').canonical)
    expect(meta.openGraph?.title).toBe(page('/services/banking').shareTitle)
    expect(meta.twitter?.title).toBe(page('/services/banking').twitterTitle)
    expect(JSON.stringify(meta.openGraph?.images)).toContain('/pictures/banking.avif')
  })

  it('REQ-032: a service or post with its own search details uses them', () => {
    const service = serviceMetadata({ title: 'Banking', webName: 'banking', description: 'd', seo: { title: 'Bank accounts in Dubai', description: 'Own text', hideFromSearch: true } } as never, global)
    expect(service.title).toEqual({ absolute: 'Bank accounts in Dubai | Emirate Hub' })
    expect(service.description).toBe('Own text')
    expect(service.robots).toMatchObject({ index: false })
    const post = postMetadata({ title: 'Setting up', webName: 'setting-up', excerpt: 'Short', publishedOn: '2026-01-02T00:00:00.000Z', seo: {} } as never, global)
    expect(post.title).toEqual({ absolute: 'Setting up | Emirate Hub' })
    expect(post.alternates?.canonical).toBe(`${SITE}/blog/setting-up`)
    expect(post.openGraph).toMatchObject({ type: 'article', publishedTime: '2026-01-02T00:00:00.000Z' })
  })

  it('REQ-032: structured data reads the company details from Payload', () => {
    expect(global).toMatchObject({
      siteUrl: SITE, siteName: 'Emirate Hub', organizationName: 'Emirate Hub Corporate Services', supportPhone: '+971 50 943 2297', supportEmail: 'info@emiratehub.ae',
      addressStreet: 'Unit 2204, Iris Bay Tower', addressLocality: 'Business Bay, Dubai', addressCountry: 'AE', defaultSeoTitle: 'Emirate Hub | Default',
    })
    expect(global.socialLinks).toEqual([{ platform: 'linkedin', url: 'https://linkedin.com/company/x' }])
  })
})

describe('descriptions, sharing pictures and missing pages (#201)', () => {
  it('REQ-032: text made from a service or post is cut at a word before 155 characters; an editor\'s own is kept', () => {
    const long = 'We open company bank accounts with the leading UAE banks, prepare every document, book the meetings, and stay with you until the account is ready to use today.'
    const cut = shortDescription(long)
    expect(cut).toBe('We open company bank accounts with the leading UAE banks, prepare every document, book the meetings, and stay with you until the account is ready to use…')
    expect(shortDescription('Short and sweet.')).toBe('Short and sweet.')
    expect(shortDescription('')).toBeUndefined()
    const own = pageMetadata({ description: long } as never, { path: '/x', title: 'X', description: long }, global)
    expect(own.description).toBe(long)
  })

  it('REQ-032 (Q79): a page with no sharing picture of its own shares its top picture', () => {
    const meta = pageMetadata(null, { path: '/about', title: 'About', image: { url: '/api/media/file/team.jpg', filename: 'team.jpg', alt: 'Team' } as never }, global)
    expect(JSON.stringify(meta.openGraph?.images)).toContain('/pictures/team.jpg')
  })

  it('REQ-030: a missing page asks search engines to leave it out and names no address of its own', () => {
    expect(NOT_FOUND_METADATA.robots).toEqual({ index: false, follow: true })
    expect(NOT_FOUND_METADATA.alternates.canonical).toBeNull()
  })
})

describe('robots.txt and the sitemap (REQ-030)', () => {
  it('REQ-030: robots.txt keeps search engines out of the admin, the API and previews, but lets them see pictures', () => {
    const robots = robotsFor(SITE, { live: true, keepOut: [] })
    expect(robots.sitemap).toBe(`${SITE}/sitemap.xml`)
    const rules = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules
    expect(rules.disallow).toEqual(['/admin', '/api/', '/preview', '/site-refresh'])
    expect(rules.allow).toEqual(['/', '/pictures/'])
  })

  const services = [
    { webName: 'banking', type: 'main', updatedAt: '2026-01-01T00:00:00.000Z' },
    { webName: 'tax-readiness', type: 'additional', updatedAt: '2026-01-01T00:00:00.000Z' },
    { webName: 'licence-deal', type: 'offer', updatedAt: '2026-01-01T00:00:00.000Z' },
    { webName: 'quiet', type: 'main', seo: { hideFromSearch: true }, updatedAt: '2026-01-01T00:00:00.000Z' },
  ] as never
  const urls = (posts: unknown[], legal: unknown[] = []) => sitemapFor(SITE, { services, posts: posts as never, legalPages: legal as never }).map((entry) => entry.url)

  it('REQ-030: the sitemap lists the main pages and every service page, additional ones too (W7), but not offers or hidden pages', () => {
    expect(urls([])).toEqual([`${SITE}/`, `${SITE}/services`, `${SITE}/about`, `${SITE}/services/banking`, `${SITE}/services/tax-readiness`])
  })

  it('REQ-030: the blog, posts and legal pages are listed once published, and hidden ones are left out', () => {
    const list = urls(
      [{ webName: 'setting-up', updatedAt: '2026-01-01T00:00:00.000Z' }, { webName: 'draft-ish', seo: { hideFromSearch: true }, updatedAt: '2026-01-01T00:00:00.000Z' }],
      [{ webName: 'privacy-policy', updatedAt: '2026-01-01T00:00:00.000Z' }],
    )
    expect(list).toContain(`${SITE}/blog`)
    expect(list).toContain(`${SITE}/blog/setting-up`)
    expect(list).toContain(`${SITE}/privacy-policy`)
    expect(list).not.toContain(`${SITE}/blog/draft-ish`)
  })
})

describe('old addresses (REQ-031)', () => {
  it('REQ-031: /coming-soon goes to the home page for good (W6)', async () => {
    const rules = (await nextConfig.redirects?.()) ?? []
    expect(rules).toContainEqual({ source: '/coming-soon', destination: '/', permanent: true })
  })
})

describe('search settings (REQ-073, REQ-074, REQ-075)', () => {
  const rulesOf = (robots: ReturnType<typeof robotsFor>) => (Array.isArray(robots.rules) ? robots.rules[0] : robots.rules)

  it('REQ-073: robots on the live site and on a test server', () => {
    const live = robotsFor(SITE, { live: true, keepOut: [] })
    expect(rulesOf(live).allow).toEqual(['/', '/pictures/'])
    expect(rulesOf(live).disallow).toEqual(['/admin', '/api/', '/preview', '/site-refresh'])
    expect(live.sitemap).toBe(`${SITE}/sitemap.xml`)

    const test = robotsFor(SITE, { live: false, keepOut: ['/old-offers'] })
    expect(rulesOf(test)).toEqual({ userAgent: '*', disallow: '/' })
    expect(test.sitemap).toBeUndefined()
  })

  it('REQ-073: an added address is kept out', () => {
    const robots = robotsFor(SITE, { live: true, keepOut: ['/old-offers', ' /thank-you '] })
    expect(rulesOf(robots).disallow).toEqual(['/admin', '/api/', '/preview', '/site-refresh', '/old-offers', '/thank-you'])
  })

  it('REQ-074: unticking "Show in sitemap" or ticking "Hide from search" leaves the sitemap', () => {
    const at = '2026-01-01T00:00:00.000Z'
    const list = sitemapFor(SITE, {
      services: [
        { webName: 'shown', type: 'main', updatedAt: at },
        { webName: 'unticked', type: 'main', seo: { inSitemap: false }, updatedAt: at },
        { webName: 'hidden', type: 'main', seo: { hideFromSearch: true }, updatedAt: at },
      ] as never,
      posts: [{ webName: 'unticked-post', seo: { inSitemap: false }, updatedAt: at }] as never,
      legalPages: [{ webName: 'terms', seo: { inSitemap: false }, updatedAt: at }] as never,
      pages: { about: { seo: { inSitemap: false } }, services: { seo: { hideFromSearch: true } } } as never,
    }).map((entry) => entry.url)
    expect(list).toEqual([`${SITE}/`, `${SITE}/blog`, `${SITE}/services/shown`])
  })

  it('REQ-075: each default appears in the page\'s code', () => {
    const defaults = globalSeoFrom(
      {
        company: null,
        searchTracking: {
          siteName: 'Sample Site', defaultTitle: 'Sample Site | Home', defaultDescription: 'Sample text.', titleEnding: 'Sample Ending',
          xAccount: '@sample', googleCode: 'google-code-123', bingCode: 'BING123ABC',
          defaultShareImage: { url: '/api/media/file/share.jpg', filename: 'share.jpg', mimeType: 'image/jpeg', alt: 'Share', width: 1200, height: 630 },
        },
      } as never,
      SITE,
    )
    const site = siteMetadata(defaults)
    expect(site.verification).toEqual({ google: 'google-code-123', other: { 'msvalidate.01': 'BING123ABC' } })
    expect(site.twitter).toMatchObject({ site: '@sample' })
    expect(site.description).toBe('Sample text.')
    expect(JSON.stringify(site.openGraph)).toContain('/pictures/share.jpg')

    const about = pageMetadata({ title: 'About us' }, { path: '/about', title: 'About' }, defaults)
    expect(about.title).toEqual({ absolute: 'About us | Sample Ending' })
    expect(about.twitter).toMatchObject({ site: '@sample' })
    expect(pageTitle('Banking | Sample Ending', { ending: 'Sample Ending' })).toBe('Banking | Sample Ending')
  })

  it('REQ-075: the canonical address is automatic, and the override wins', () => {
    const auto = pageMetadata({}, { path: '/about', title: 'About' }, global)
    expect(auto.alternates?.canonical).toBe(`${SITE}/about`)
    const path = pageMetadata({ canonical: '/about-us' }, { path: '/about', title: 'About' }, global)
    expect(path.alternates?.canonical).toBe(`${SITE}/about-us`)
    const full = pageMetadata({ canonical: 'https://partner.example/about' }, { path: '/about', title: 'About' }, global)
    expect(full.alternates?.canonical).toBe('https://partner.example/about')
  })
})
