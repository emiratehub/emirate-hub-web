import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { draftMode, headers } from 'next/headers'
import { getPayload, type Payload } from 'payload'

import { CONTENT_TAG } from '../cms/refresh'
import { previewReader } from './preview'
import { globalSeoFrom } from './seo'
import { type Reader, readGlobal, readList, readOne } from './read'

/** REQ-007: in draft mode, someone signed in to Payload reads drafts. Everyone else reads as a visitor. */
const reader = async (): Promise<Reader> => {
  const { isEnabled } = await draftMode()
  if (!isEnabled) return {}
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return previewReader({ isEnabled, user })
}

/**
 * ADR-0026 W1: the website's only way to read content. Each published read is kept until something is
 * published (REQ-010). If the database is down, the kept copy is still served (REQ-015). A preview
 * (REQ-007) reads drafts directly and is never kept.
 */
const cached = <A extends string[], R>(name: string, read: (payload: Payload, as: Reader, ...args: A) => Promise<R>) => {
  const published = unstable_cache(
    async (...args: A) => read(await getPayload({ config }), {}, ...args),
    ['content', process.env.CONTENT_BUILD ?? 'dev', name],
    { tags: [CONTENT_TAG] },
  )
  return async (...args: A): Promise<R> => {
    const as = await reader()
    return as.draft ? read(await getPayload({ config }), as, ...args) : published(...args)
  }
}

export const getHome = cached('home', (payload, as) => readGlobal(payload, 'home', as))
export const getAbout = cached('about', (payload, as) => readGlobal(payload, 'about', as))
export const getServicesPage = cached('services-page', (payload, as) => readGlobal(payload, 'services-page', as))
export const getBlogPage = cached('blog-page', (payload, as) => readGlobal(payload, 'blog-page', as))

/** Company details, header and footer, brand, and search and tracking: what every page needs. */
export const getSettings = cached('settings', async (payload, as) => {
  const [company, headerFooter, brand, searchTracking] = await Promise.all([
    readGlobal(payload, 'company-details', as),
    readGlobal(payload, 'header-footer', as),
    readGlobal(payload, 'brand', as),
    readGlobal(payload, 'search-tracking', { ...as, server: true }),
  ])
  return { company, headerFooter, brand, searchTracking }
})

export const getServices = cached('services', (payload, as) => readList(payload, 'services', { ...as, sort: 'position' }))
export const getService = cached('service', (payload, as, webName: string) => readOne(payload, 'services', webName, as))
export const getPosts = cached('posts', (payload, as) => readList(payload, 'posts', { ...as, sort: '-publishedOn' }))
export const getPost = cached('post', (payload, as, webName: string) => readOne(payload, 'posts', webName, as))
export const getTestimonials = cached('testimonials', (payload, as) => readList(payload, 'testimonials', { ...as, sort: 'createdAt' }))
export const getLegalPages = cached('legal-pages', (payload, as) => readList(payload, 'legal-pages', as))

/** REQ-007: true while a signed-in editor previews drafts. */
export const isPreviewing = async () => Boolean((await reader()).draft)

/** REQ-032: company details and Search and tracking, shaped for titles and structured data. */
export const getGlobalSeo = async () => globalSeoFrom(await getSettings())
