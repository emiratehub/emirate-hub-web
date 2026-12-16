import type { Metadata, MetadataRoute } from 'next'

import type { LegalPage, Media, Post, Service } from '../../payload-types'
import type { GlobalSeoData, PageSeoData } from '../../types/seo'
import { generatePageMetadata } from '../../lib/seo/metadata'
import type { getSettings } from './content'
import { pictureOf } from './site'

type Settings = Awaited<ReturnType<typeof getSettings>>
type Seo = {
  title?: string | null
  description?: string | null
  shareTitle?: string | null
  shareDescription?: string | null
  shareImage?: string | Media | null
  hideFromSearch?: boolean | null
}

export const BRAND = 'Emirate Hub'

/** Where the website runs, from SITE_URL. Canonical addresses, the sitemap and structured data use it. */
export const siteUrl = () => process.env.SITE_URL?.trim().replace(/\/+$/, '') || 'https://emiratehub.ae'

/**
 * ADR-0026 W8: the title is written once and " | Emirate Hub" is added once. A brand ending someone already
 * typed (" | Emirate Hub Dubai") is replaced, not repeated. The home page keeps its full title.
 */
export const pageTitle = (title: string, home = false) => {
  const written = title.trim()
  if (home) return written
  const base = written.replace(/\s*\|\s*Emirate Hub[^|]*$/i, '').trim()
  return base && base !== BRAND ? `${base} | ${BRAND}` : BRAND
}

/** Company details and Search and tracking, in the shape the structured data and metadata builders use. */
export const globalSeoFrom = ({ company, searchTracking }: Pick<Settings, 'company' | 'searchTracking'>, site = siteUrl()): GlobalSeoData => ({
  siteUrl: site,
  siteName: searchTracking?.siteName ?? BRAND,
  locale: 'en_AE',
  defaultSeoTitle: searchTracking?.defaultTitle,
  defaultMetaDescription: searchTracking?.defaultDescription,
  defaultOgImage: pictureOf(searchTracking?.defaultShareImage)?.url,
  organizationName: company?.legalName,
  organizationDescription: company?.about,
  supportPhone: company?.phone,
  supportEmail: company?.email,
  addressStreet: [company?.address?.unit, company?.address?.building].filter(Boolean).join(', ') || undefined,
  addressLocality: company?.address?.area,
  addressCountry: company?.address?.country,
  socialLinks: (company?.social ?? []).map((link) => ({ platform: link.platform, url: link.link })),
})

type Fallback = { path: string; title: string; description?: string | null; image?: string | Media | null; shareTitle?: string; home?: boolean }

const pageSeoFrom = (seo: Seo | null | undefined, fallback: Fallback): PageSeoData => ({
  seoTitle: pageTitle(seo?.title || fallback.title, fallback.home),
  metaDescription: seo?.description || fallback.description || undefined,
  ogTitle: seo?.shareTitle || fallback.shareTitle || undefined,
  ogDescription: seo?.shareDescription || undefined,
  ogImage: pictureOf(seo?.shareImage)?.url || pictureOf(fallback.image)?.url || undefined,
  noIndex: Boolean(seo?.hideFromSearch),
  noFollow: Boolean(seo?.hideFromSearch),
})

/** REQ-032: a page's title, description, share details and search-engine rules, from its search details in Payload. */
export const pageMetadata = (seo: Seo | null | undefined, fallback: Fallback, global: GlobalSeoData): Metadata => {
  const meta = generatePageMetadata(pageSeoFrom(seo, fallback), global, fallback.path)
  return { ...meta, title: { absolute: String(meta.title) } }
}

/** A service page. Without its own search details it keeps today's titles: the name, and "Emirate Hub Corporate Services" when shared. */
export const serviceMetadata = (service: Service, global: GlobalSeoData): Metadata => {
  const meta = pageMetadata(
    service.seo,
    { path: `/services/${service.webName}`, title: service.title, description: service.description, image: service.image, shareTitle: `${service.title} | Emirate Hub Corporate Services` },
    global,
  )
  return service.seo?.shareTitle ? meta : { ...meta, twitter: { ...meta.twitter, title: pageTitle(service.title) } }
}

/** A blog post: shared as an article, with its date. */
export const postMetadata = (post: Post, global: GlobalSeoData): Metadata => {
  const meta = pageMetadata(post.seo, { path: `/blog/${post.webName}`, title: post.title, description: post.excerpt, image: post.image, shareTitle: post.title }, global)
  return {
    ...meta,
    openGraph: { ...meta.openGraph, type: 'article', publishedTime: post.publishedOn ?? undefined, authors: post.author?.name ? [post.author.name] : [] },
  }
}

/** REQ-030, ADR-0024 Q15: search engines stay out of the admin, the API and previews, but may see pictures. */
export const robotsFor = (site: string): MetadataRoute.Robots => ({
  rules: { userAgent: '*', allow: ['/', '/api/media/file/'], disallow: ['/admin', '/api/', '/preview'] },
  sitemap: `${site}/sitemap.xml`,
})

const visible = (item: { seo?: Seo | null }) => !item.seo?.hideFromSearch
const entry = (url: string, updatedAt: string | undefined, changeFrequency: 'daily' | 'weekly' | 'monthly', priority: number) => ({
  url,
  lastModified: updatedAt ? new Date(updatedAt) : new Date(),
  changeFrequency,
  priority,
})

/** REQ-030, W7: the main pages, all service pages (not offers), and published posts and legal pages, without hidden ones. */
export const sitemapFor = (site: string, { services, posts, legalPages }: { services: Service[]; posts: Post[]; legalPages: LegalPage[] }): MetadataRoute.Sitemap => [
  entry(`${site}/`, undefined, 'daily', 1),
  entry(`${site}/services`, undefined, 'weekly', 0.9),
  entry(`${site}/about`, undefined, 'monthly', 0.8),
  ...(posts.length > 0 ? [entry(`${site}/blog`, undefined, 'daily', 0.8)] : []),
  ...services.filter((s) => s.type !== 'offer' && visible(s)).map((s) => entry(`${site}/services/${s.webName}`, s.updatedAt, 'weekly', 0.8)),
  ...posts.filter(visible).map((p) => entry(`${site}/blog/${p.webName}`, p.updatedAt, 'weekly', 0.7)),
  ...legalPages.filter(visible).map((l) => entry(`${site}/${l.webName}`, l.updatedAt, 'monthly', 0.3)),
]
