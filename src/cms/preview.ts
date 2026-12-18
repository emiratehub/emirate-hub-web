import type { Config } from 'payload'

/** ADR-0026 W2: lists and pages the website shows, so they get the Preview button and panel. */
const COLLECTIONS = ['services', 'posts', 'legal-pages', 'testimonials', 'categories']
// ADR-0029 Q69: settings pages (Header and footer, Company details, Brand) have no drafts, so a preview could
// only show what is already live. They have none.
const GLOBALS = ['home', 'about', 'services-page', 'blog-page']
const PAGES: Record<string, string> = { home: '/', about: '/about', 'services-page': '/services', 'blog-page': '/blog' }

/** Where a page or item shows on the website. Anything without its own page previews the home page. */
export const previewPath = (slug: string, doc: Record<string, unknown>) => {
  if (PAGES[slug]) return PAGES[slug]
  const webName = typeof doc.webName === 'string' ? doc.webName : ''
  if (!webName) return '/'
  if (slug === 'services') return doc.type === 'offer' ? '/' : `/services/${webName}`
  if (slug === 'posts') return `/blog/${webName}`
  if (slug === 'legal-pages') return `/${webName}`
  return '/'
}

/** The address that turns on preview and then opens the page. */
export const previewUrl = (siteUrl: string, slug: string, doc: Record<string, unknown>) =>
  `${siteUrl}/preview?path=${encodeURIComponent(previewPath(slug, doc))}`

/** REQ-007: adds the Preview button to each, and the preview panel at phone, tablet and desktop widths. */
export const withPreview =
  (siteUrl: string) =>
  (config: Config): Config => ({
    ...config,
    admin: {
      ...config.admin,
      livePreview: {
        url: ({ data, collectionConfig, globalConfig }) => previewUrl(siteUrl, collectionConfig?.slug ?? globalConfig?.slug ?? '', data),
        collections: COLLECTIONS,
        globals: GLOBALS,
        breakpoints: [
          { label: 'Phone', name: 'phone', width: 375, height: 667 },
          { label: 'Tablet', name: 'tablet', width: 768, height: 1024 },
          { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
        ],
      },
    },
    collections: config.collections?.map((collection) =>
      COLLECTIONS.includes(collection.slug)
        ? { ...collection, admin: { ...collection.admin, preview: (doc) => previewUrl(siteUrl, collection.slug, doc) } }
        : collection,
    ),
    globals: config.globals?.map((global) =>
      GLOBALS.includes(global.slug) ? { ...global, admin: { ...global.admin, preview: (doc) => previewUrl(siteUrl, global.slug, doc) } } : global,
    ),
  })
