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
  inSitemap?: boolean | null
  canonical?: string | null
}

/** Where the website runs, from SITE_URL. Canonical addresses, the sitemap and structured data use it. */
export const siteUrl = () => process.env.SITE_URL?.trim().replace(/\/+$/, '') || 'https://emiratehub.ae'

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * ADR-0026 W8, REQ-075: the title is written once and " | <title ending>" is added once. An ending someone
 * already typed (" | Emirate Hub Dubai") is replaced, not repeated. The home page keeps its full title.
 */
export const pageTitle = (title: string, { home = false, ending = '' }: { home?: boolean; ending?: string } = {}) => {
  const written = title.trim()
  if (home || !ending) return written
  const base = written.replace(new RegExp(`\\s*\\|\\s*${escape(ending)}[^|]*$`, 'i'), '').trim()
  return base && base !== ending ? `${base} | ${ending}` : ending
}

/** Company details and Search and tracking, in the shape the structured data and metadata builders use. */
export const globalSeoFrom = ({ company, searchTracking }: Pick<Settings, 'company' | 'searchTracking'>, site = siteUrl()): GlobalSeoData => ({
  siteUrl: site,
  // #174 (ADR-0029 Q60): left empty, they use Company details → Name.
  siteName: searchTracking?.siteName || company?.name || undefined,
  titleEnding: searchTracking?.titleEnding || company?.name || undefined,
  xAccount: searchTracking?.xAccount ?? undefined,
  googleCode: searchTracking?.googleCode ?? undefined,
  bingCode: searchTracking?.bingCode ?? undefined,
  keepOut: (searchTracking?.keepOut ?? []).map((row) => row.address),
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

/**
 * #201: Google shows about 155 characters of a description. Text made from a service or post (when its
 * own search description is empty) is cut at a word before that, with "…". An editor's own
 * description is used as written; its box warns above 160 (REQ-081).
 */
export const shortDescription = (text?: string | null, max = 155): string | undefined => {
  const flat = text?.replace(/\s+/g, ' ').trim()
  if (!flat || flat.length <= max) return flat || undefined
  const cut = flat.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.\-–—]+$/, '')}…`
}

type Fallback = { path: string; title: string; description?: string | null; image?: string | Media | null; shareTitle?: string; home?: boolean }

const pageSeoFrom = (seo: Seo | null | undefined, fallback: Fallback, ending?: string): PageSeoData => ({
  seoTitle: pageTitle(seo?.title || fallback.title, { home: fallback.home, ending }),
  canonicalUrl: seo?.canonical || undefined,
  metaDescription: seo?.description || shortDescription(fallback.description),
  ogTitle: seo?.shareTitle || fallback.shareTitle || undefined,
  ogDescription: seo?.shareDescription || undefined,
  ogImage: pictureOf(seo?.shareImage)?.url || pictureOf(fallback.image)?.url || undefined,
  noIndex: Boolean(seo?.hideFromSearch),
  noFollow: Boolean(seo?.hideFromSearch),
})

/** The title a page's metadata ended with, for its structured data (REQ-076). */
export const titleOf = (meta: Metadata) =>
  meta.title && typeof meta.title === 'object' && 'absolute' in meta.title ? String(meta.title.absolute) : String(meta.title ?? '')

/** REQ-077 (ADR-0029 Q21): the browser-tab and home-screen icon, from the Brand page. */
export const brandIcons = ({ brand }: Pick<Settings, 'brand'>): Metadata['icons'] => {
  const icon = brand?.icon
  const url = pictureOf(icon)?.url
  if (!url || typeof icon !== 'object' || !icon) return undefined
  return { icon: [{ url, type: icon.mimeType ?? undefined }], apple: [{ url }] }
}

/**
 * REQ-075 (ADR-0029 Q18): what every page starts from: the default title, description and sharing picture,
 * the X account, and the Google and Bing ownership codes. A page's own details replace these.
 */
export const siteMetadata = (global: GlobalSeoData, icons?: Metadata['icons']): Metadata => {
  const site = global.siteUrl ?? siteUrl()
  const title = global.defaultSeoTitle || global.siteName || ''
  const images = global.defaultOgImage ? [{ url: global.defaultOgImage, alt: title, width: 1200, height: 630 }] : undefined
  return {
    metadataBase: new URL(site),
    title: { absolute: title },
    description: global.defaultMetaDescription,
    alternates: { canonical: site },
    openGraph: { title, description: global.defaultMetaDescription, url: site, siteName: global.siteName, locale: global.locale, type: 'website', images },
    twitter: {
      card: 'summary_large_image',
      title,
      description: global.defaultMetaDescription,
      images: global.defaultOgImage ? [global.defaultOgImage] : undefined,
      ...(global.xAccount && { site: global.xAccount }),
    },
    ...((global.googleCode || global.bingCode) && {
      verification: {
        ...(global.googleCode && { google: global.googleCode }),
        ...(global.bingCode && { other: { 'msvalidate.01': global.bingCode } }),
      },
    }),
    ...(icons && { icons }),
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: global.siteName },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
  }
}

/** REQ-066: a page with no search title of its own falls back to its banner heading. */
export const headingOf = (hero: { title?: string | null; highlight?: string | null } | null | undefined) =>
  [hero?.title, hero?.highlight].filter(Boolean).join(' ')

/** REQ-066: the title of a missing page, from Site text's "Page not found" heading and the title ending. */
export const missingMetadata = (notFound: { titleStart?: string | null; titleEnd?: string | null } | null | undefined, global: GlobalSeoData): Metadata => ({
  title: { absolute: pageTitle([notFound?.titleStart, notFound?.titleEnd].filter(Boolean).join(' '), { ending: global.titleEnding }) },
})

/** REQ-032: a page's title, description, share details and search-engine rules, from its search details in Payload. */
export const pageMetadata = (seo: Seo | null | undefined, fallback: Fallback, global: GlobalSeoData): Metadata => {
  const meta = generatePageMetadata(pageSeoFrom(seo, fallback, global.titleEnding), global, fallback.path)
  return { ...meta, title: { absolute: String(meta.title) }, twitter: { ...meta.twitter, ...(global.xAccount && { site: global.xAccount }) } }
}

/** A service page. Without its own search details it keeps today's titles: the name, and the full company name (Company details) when shared. */
export const serviceMetadata = (service: Service, global: GlobalSeoData): Metadata => {
  const meta = pageMetadata(
    service.seo,
    { path: `/services/${service.webName}`, title: service.title, description: service.description, image: service.image, shareTitle: global.organizationName ? `${service.title} | ${global.organizationName}` : service.title },
    global,
  )
  return service.seo?.shareTitle ? meta : { ...meta, twitter: { ...meta.twitter, title: pageTitle(service.title, { ending: global.titleEnding }) } }
}

/** A blog post: shared as an article, with its date. */
export const postMetadata = (post: Post, global: GlobalSeoData): Metadata => {
  const meta = pageMetadata(post.seo, { path: `/blog/${post.webName}`, title: post.title, description: post.excerpt, image: post.image, shareTitle: post.title }, global)
  return {
    ...meta,
    openGraph: { ...meta.openGraph, type: 'article', publishedTime: post.publishedOn ?? undefined, authors: typeof post.author === 'object' && post.author ? [post.author.name] : [] },
  }
}

/**
 * REQ-030, REQ-073 (ADR-0029 Q16): on the live site, search engines stay out of the admin, the API, previews,
 * the refresh address and the admins' extra list, but may see pictures. Every other server keeps them out.
 */
export const robotsFor = (site: string, { live, keepOut }: { live: boolean; keepOut: string[] }): MetadataRoute.Robots =>
  live
    ? {
        rules: {
          userAgent: '*',
          allow: ['/', '/pictures/'],
          disallow: ['/admin', '/api/', '/preview', '/site-refresh', ...keepOut.map((address) => address.trim()).filter(Boolean)],
        },
        sitemap: `${site}/sitemap.xml`,
      }
    : { rules: { userAgent: '*', disallow: '/' } }

/** REQ-074: hidden from search, or "Show in sitemap" unticked, leaves the sitemap. */
const visible = (item: { seo?: Seo | null } | null | undefined) => !item?.seo?.hideFromSearch && item?.seo?.inSitemap !== false
type MainPages = Partial<Record<'home' | 'about' | 'services' | 'blog', { seo?: Seo | null } | null>>
const entry = (url: string, updatedAt: string | undefined, changeFrequency: 'daily' | 'weekly' | 'monthly', priority: number) => ({
  url,
  lastModified: updatedAt ? new Date(updatedAt) : new Date(),
  changeFrequency,
  priority,
})

/** REQ-030, W7: the main pages, all service pages (not offers), and published posts and legal pages, without hidden ones. */
export const sitemapFor = (
  site: string,
  { services, posts, legalPages, pages = {} }: { services: Service[]; posts: Post[]; legalPages: LegalPage[]; pages?: MainPages },
): MetadataRoute.Sitemap => [
  ...(visible(pages.home ?? {}) ? [entry(`${site}/`, undefined, 'daily', 1)] : []),
  ...(visible(pages.services ?? {}) ? [entry(`${site}/services`, undefined, 'weekly', 0.9)] : []),
  ...(visible(pages.about ?? {}) ? [entry(`${site}/about`, undefined, 'monthly', 0.8)] : []),
  ...(posts.length > 0 && visible(pages.blog ?? {}) ? [entry(`${site}/blog`, undefined, 'daily', 0.8)] : []),
  ...services.filter((s) => s.type !== 'offer' && visible(s)).map((s) => entry(`${site}/services/${s.webName}`, s.updatedAt, 'weekly', 0.8)),
  ...posts.filter(visible).map((p) => entry(`${site}/blog/${p.webName}`, p.updatedAt, 'weekly', 0.7)),
  ...legalPages.filter(visible).map((l) => entry(`${site}/${l.webName}`, l.updatedAt, 'monthly', 0.3)),
]

/**
 * #201: a page that isn't there asks search engines to leave it out, and names no address of its own
 * (pointing at the home page told Google it was a copy of it).
 */
export const NOT_FOUND_METADATA = {
  robots: { index: false, follow: true },
  alternates: { canonical: null },
} satisfies Metadata
