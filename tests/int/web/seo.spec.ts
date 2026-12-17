import { describe, expect, it } from 'vitest'

import nextConfig from '../../../next.config'
import live from '../../fixtures/live-metadata.json'
import { globalSeoFrom, pageMetadata, pageTitle, postMetadata, robotsFor, serviceMetadata, sitemapFor } from '../../../src/web/seo'

const SITE = 'https://emiratehub.ae'
const page = (path: keyof typeof live.pages) => live.pages[path]

const settings = {
  company: {
    name: 'Emirate Hub', legalName: 'Emirate Hub Corporate Services', about: 'About us.', phone: '+971 50 943 2297', email: 'info@emiratehub.ae',
    address: { unit: 'Unit 2204', building: 'Iris Bay Tower', area: 'Business Bay, Dubai', country: 'AE' },
    social: [{ platform: 'linkedin', link: 'https://linkedin.com/company/x' }],
  },
  searchTracking: { siteName: 'Emirate Hub', defaultTitle: 'Emirate Hub | Default', defaultDescription: 'Default text.' },
} as never
const global = globalSeoFrom(settings, SITE)

describe('search titles (ADR-0026 W8)', () => {
  it('REQ-032: " | Emirate Hub" is added once, and the home page keeps its full title', () => {
    expect(pageTitle(page('/').title, true)).toBe(page('/').title)
    expect(pageTitle('Corporate Services & Solutions | Emirate Hub Dubai')).toBe('Corporate Services & Solutions | Emirate Hub')
    expect(pageTitle('Banking')).toBe('Banking | Emirate Hub')
    expect(pageTitle('About Emirate Hub | Certified UAE Corporate Advisory & Setup')).toBe(page('/about').title)
    expect(pageTitle('Emirate Hub')).toBe('Emirate Hub')
  })

  it('REQ-032: no live title says the brand twice at the end once fixed, and fixing twice changes nothing', () => {
    for (const { title } of Object.values(live.pages)) {
      const fixed = pageTitle(title.replace(/ \| Emirate Hub$/, ''))
      expect(fixed, title).not.toMatch(/Emirate Hub[^|]*\| Emirate Hub$/)
      expect(pageTitle(fixed)).toBe(fixed)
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
    expect(meta.description).toBe(page('/services/banking').description)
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

describe('robots.txt and the sitemap (REQ-030)', () => {
  it('REQ-030: robots.txt keeps search engines out of the admin, the API and previews, but lets them see pictures', () => {
    const robots = robotsFor(SITE)
    expect(robots.sitemap).toBe(`${SITE}/sitemap.xml`)
    const rules = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules
    expect(rules.disallow).toEqual(['/admin', '/api/', '/preview'])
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
