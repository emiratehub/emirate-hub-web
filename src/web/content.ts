import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { draftMode, headers } from 'next/headers'
import { getPayload, type Payload } from 'payload'

import { CONTENT_TAG } from '../cms/refresh'
import { previewReader } from './preview'
import { globalSeoFrom } from './seo'
import { type Reader, readGlobal, readList, readOne } from './read'
import { contentSource, NoCopyError, readFrom } from './source'

/** REQ-007: in draft mode, someone signed in to Payload reads drafts. Everyone else reads as a visitor. */
const reader = async (): Promise<Reader> => {
  const { isEnabled } = await draftMode()
  if (!isEnabled) return {}
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return previewReader({ isEnabled, user })
}

/**
 * ADR-0026 W1, ADR-0029: the website's only way to read content. Each published read is kept until
 * something is published (REQ-010). REQ-067: `CONTENT_SOURCE` picks Payload, the saved copy or nothing;
 * `none` skips the cache and the preview too, so nothing is read at all. A preview (REQ-007) reads drafts
 * directly and is never kept.
 */
const cached = <A extends string[], R>(
  name: string,
  read: (payload: Payload, as: Reader, ...args: A) => Promise<R>,
  empty: R,
) => {
  const published = unstable_cache(
    async (...args: A) => read(await getPayload({ config }), {}, ...args),
    ['content', process.env.CONTENT_BUILD ?? 'dev', name],
    { tags: [CONTENT_TAG] },
  )
  // The saved copy arrives in REQ-068. Until then there is none.
  const copy = () => Promise.reject<R>(new NoCopyError(name))
  return async (...args: A): Promise<R> => {
    const source = contentSource()
    if (source === 'none') return empty
    const as = await reader()
    if (as.draft) return read(await getPayload({ config }), as, ...args)
    return readFrom(name, { cms: () => published(...args), copy, empty }, { source })
  }
}

export const getHome = cached('home', (payload, as) => readGlobal(payload, 'home', as), null)
export const getAbout = cached('about', (payload, as) => readGlobal(payload, 'about', as), null)
export const getServicesPage = cached('services-page', (payload, as) => readGlobal(payload, 'services-page', as), null)
export const getBlogPage = cached('blog-page', (payload, as) => readGlobal(payload, 'blog-page', as), null)

/** Company details, header and footer, brand, and search and tracking: what every page needs. */
export const getSettings = cached('settings', async (payload, as) => {
  const [company, headerFooter, brand, searchTracking] = await Promise.all([
    readGlobal(payload, 'company-details', as),
    readGlobal(payload, 'header-footer', as),
    readGlobal(payload, 'brand', as),
    readGlobal(payload, 'search-tracking', { ...as, server: true }),
  ])
  return { company, headerFooter, brand, searchTracking }
}, { company: null, headerFooter: null, brand: null, searchTracking: null })

export const getServices = cached('services', (payload, as) => readList(payload, 'services', { ...as, sort: 'position' }), [])
export const getService = cached('service', (payload, as, webName: string) => readOne(payload, 'services', webName, as), null)
export const getPosts = cached('posts', (payload, as) => readList(payload, 'posts', { ...as, sort: '-publishedOn' }), [])
export const getPost = cached('post', (payload, as, webName: string) => readOne(payload, 'posts', webName, as), null)
export const getTestimonials = cached('testimonials', (payload, as) => readList(payload, 'testimonials', { ...as, sort: 'createdAt' }), [])
export const getLegalPages = cached('legal-pages', (payload, as) => readList(payload, 'legal-pages', as), [])

/** REQ-007: true while a signed-in editor previews drafts. */
export const isPreviewing = async () => Boolean((await reader()).draft)

/** REQ-032: company details and Search and tracking, shaped for titles and structured data. */
export const getGlobalSeo = async () => globalSeoFrom(await getSettings())
