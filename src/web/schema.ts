import type { Brand, CompanyDetail, SearchTracking } from '../../payload-types'
import { pictureOf } from './site'

/**
 * REQ-076 (ADR-0029 Q20): the structured data search engines read, made only from Payload: the business
 * from Company details, Search and tracking and Brand; breadcrumbs from Site text and each page's name.
 * Nothing is filled in from the code: a missing detail is left out.
 */

type Settings = { company: CompanyDetail | null; searchTracking: SearchTracking | null; brand: Brand | null }
type Hours = { days: string; closed?: boolean | null; opens?: string | null; closes?: string | null }

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const dayOf = (word: string) => DAYS.findIndex((day) => word.length >= 3 && day.toLowerCase().startsWith(word.toLowerCase().slice(0, 3)))

/** "Mon – Fri", "Monday - Thursday" or "Saturday" to the days they name; null when the words aren't days. */
const daysOf = (text: string): string[] | null => {
  const parts = text.split(/\s*[–—-]\s*|\s+to\s+/i).map((part) => part.trim()).filter(Boolean)
  const found = parts.map(dayOf)
  if (found.length === 0 || found.length > 2 || found.some((day) => day < 0)) return null
  const [from, to = from] = found
  return to >= from ? DAYS.slice(from, to + 1) : null
}

/** "9:00 AM" to "09:00"; null when it isn't a time. */
const timeOf = (text: string | null | undefined) => {
  const match = text?.trim().match(/^(\d{1,2}):(\d{2})\s*([ap])\.?m\.?$/i)
  if (!match) return null
  const hours = (Number(match[1]) % 12) + (match[3].toLowerCase() === 'p' ? 12 : 0)
  return `${String(hours).padStart(2, '0')}:${match[2]}`
}

/** Company details' opening hours as schema.org specifications. Closed days and lines it can't read are left out. */
export const openingHours = (lines: Hours[]) =>
  lines.flatMap((line) => {
    const days = daysOf(line.days)
    const opens = timeOf(line.opens)
    const closes = timeOf(line.closes)
    return !line.closed && days && opens && closes ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens, closes }] : []
  })

const some = <T>(list: T[]) => (list.length > 0 ? list : undefined)
const absolute = (site: string, url: string | undefined) => (url ? (url.startsWith('http') ? url : `${site}${url}`) : undefined)

/** The business, for every page. */
export const businessSchema = ({ company, searchTracking, brand }: Settings, site: string) => {
  const business = searchTracking?.business
  const address = company?.address
  const street = [address?.unit, address?.building].filter(Boolean).join(', ')
  const hours = some(openingHours(company?.hours ?? []))
  const areas = some((business?.areas ?? []).map((area) => ({ '@type': 'Place', name: area.name })))
  const social = some((company?.social ?? []).map((account) => account.link))
  // #174 (ADR-0029 Q61): the map position sits with the address in Company details.
  const hasPosition = typeof company?.latitude === 'number' && typeof company?.longitude === 'number'
  const fields = {
    '@context': 'https://schema.org',
    '@type': business?.type ?? 'ProfessionalService',
    '@id': `${site}/#organization`,
    name: company?.legalName || company?.name || undefined,
    url: site,
    logo: absolute(site, pictureOf(brand?.logo)?.url),
    description: company?.about || undefined,
    telephone: company?.phone || undefined,
    email: company?.email || undefined,
    address: address
      ? { '@type': 'PostalAddress', streetAddress: street || undefined, addressLocality: address.area || undefined, addressCountry: address.country || undefined }
      : undefined,
    geo: hasPosition ? { '@type': 'GeoCoordinates', latitude: company?.latitude, longitude: company?.longitude } : undefined,
    areaServed: areas,
    openingHoursSpecification: hours,
    sameAs: social,
  }
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as typeof fields
}

/** The website itself, for every page. */
export const webSiteSchema = (site: string, name: string | undefined) => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${site}/#website`,
  url: site,
  ...(name && { name }),
  publisher: { '@id': `${site}/#organization` },
  inLanguage: 'en-AE',
})

type Crumb = { name: string; path: string }

/** REQ-076: every page's breadcrumbs, starting at the home page, with Site text's word for it. */
export const breadcrumbsFor = (site: string, path: { home?: string | null }, crumbs: Crumb[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: path.home ?? '', path: '/' }, ...crumbs].map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: `${site}${crumb.path}`,
  })),
})

/** A page of the website, named as its title. */
export const pageSchema = (site: string, { type, path, name, description }: { type: string; path: string; name: string; description?: string | null }) => ({
  '@context': 'https://schema.org',
  '@type': type,
  '@id': `${site}${path}#webpage`,
  url: `${site}${path}`,
  name,
  ...(description && { description }),
  isPartOf: { '@id': `${site}/#website` },
  about: { '@id': `${site}/#organization` },
})

/** A service page: provided by the business, in the areas it serves. */
export const serviceSchema = (
  site: string,
  service: { webName: string; title: string; description?: string | null; image?: string | null },
  areas: { name: string }[] = [],
) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  '@id': `${site}/services/${service.webName}#service`,
  name: service.title,
  serviceType: service.title,
  ...(service.description && { description: service.description }),
  url: `${site}/services/${service.webName}`,
  provider: { '@id': `${site}/#organization` },
  ...(areas.length > 0 && { areaServed: areas.map((area) => ({ '@type': 'Place', name: area.name })) }),
  ...(service.image && { image: absolute(site, service.image) }),
})

/** A blog post, published by the business. */
export const articleSchema = (
  site: string,
  post: { webName: string; title: string; excerpt?: string | null; image?: string | null; publishedOn?: string | null; updatedAt?: string | null; author?: string | null },
) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  '@id': `${site}/blog/${post.webName}#article`,
  headline: post.title,
  ...(post.excerpt && { description: post.excerpt }),
  url: `${site}/blog/${post.webName}`,
  ...(post.image && { image: [absolute(site, post.image)] }),
  ...(post.publishedOn && { datePublished: post.publishedOn }),
  ...(post.updatedAt && { dateModified: post.updatedAt }),
  ...(post.author && { author: { '@type': 'Person', name: post.author } }),
  publisher: { '@id': `${site}/#organization` },
  mainEntityOfPage: { '@type': 'WebPage', '@id': `${site}/blog/${post.webName}` },
})
