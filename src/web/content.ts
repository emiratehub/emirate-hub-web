import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { draftMode, headers } from 'next/headers'
import { getPayload, type Payload } from 'payload'

import { CONTENT_TAG } from '../cms/refresh'
import { previewReader } from './preview'
import { globalSeoFrom } from './seo'
import { type Reader, readOne } from './read'
import { readCopy } from './copy'
import { parts } from './parts'
import { contentSource, readFrom } from './source'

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
  // REQ-068: most parts are one file of the saved copy, named like the part.
  copy: (...args: A) => Promise<R> = () => readCopy<R>(name),
) => {
  const published = unstable_cache(
    async (...args: A) => read(await getPayload({ config }), {}, ...args),
    ['content', process.env.CONTENT_BUILD ?? 'dev', name],
    { tags: [CONTENT_TAG] },
  )
  return async (...args: A): Promise<R> => {
    const source = contentSource()
    if (source === 'none') return empty
    const as = await reader()
    if (as.draft) return read(await getPayload({ config }), as, ...args)
    return readFrom(name, { cms: () => published(...args), copy: () => copy(...args), empty }, { source })
  }
}

export const getHome = cached('home', parts.home, null)
export const getAbout = cached('about', parts.about, null)
export const getServicesPage = cached('services-page', parts['services-page'], null)
export const getBlogPage = cached('blog-page', parts['blog-page'], null)

/** Company details, header and footer, brand, and search and tracking: what every page needs. */
export const getSettings = cached('settings', parts.settings, { company: null, headerFooter: null, brand: null, searchTracking: null, siteText: null })

export const getServices = cached('services', parts.services, [])
/**
 * C2: one item, found in its list, so a made-up address never adds a kept entry of its own. A preview
 * still reads the item's newest draft.
 */
const oneOf =
  <T extends { webName: string }>(list: () => Promise<T[]>, preview: (payload: Payload, as: Reader, webName: string) => Promise<T | null>) =>
  async (webName: string): Promise<T | null> => {
    if (contentSource() === 'none') return null
    const as = await reader()
    if (as.draft) return preview(await getPayload({ config }), as, webName)
    return (await list()).find((item) => item.webName === webName) ?? null
  }

export const getService = oneOf(getServices, (payload, as, webName) => readOne(payload, 'services', webName, as))
export const getPosts = cached('posts', parts.posts, [])
export const getPost = oneOf(getPosts, (payload, as, webName) => readOne(payload, 'posts', webName, as))
export const getTestimonials = cached('testimonials', parts.testimonials, [])
export const getLegalPages = cached('legal-pages', parts['legal-pages'], [])

/** REQ-007: true while a signed-in editor previews drafts. */
export const isPreviewing = async () => Boolean((await reader()).draft)

/** REQ-032: company details and Search and tracking, shaped for titles and structured data. */
export const getGlobalSeo = async () => globalSeoFrom(await getSettings())
