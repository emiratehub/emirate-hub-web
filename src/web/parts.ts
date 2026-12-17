import type { Payload } from 'payload'

import { type Reader, readGlobal, readList } from './read'

/**
 * Every piece of content the website reads, by name. The website reads them through the cache
 * (`content.ts`), and the saved copy (`copy.ts`) keeps one file per name (REQ-068).
 */
export const parts = {
  home: (payload: Payload, as: Reader) => readGlobal(payload, 'home', as),
  about: (payload: Payload, as: Reader) => readGlobal(payload, 'about', as),
  'services-page': (payload: Payload, as: Reader) => readGlobal(payload, 'services-page', as),
  'blog-page': (payload: Payload, as: Reader) => readGlobal(payload, 'blog-page', as),
  /** Company details, header and footer, brand, search and tracking, and site text: what every page needs. */
  settings: async (payload: Payload, as: Reader) => {
    const [company, headerFooter, brand, searchTracking, siteText] = await Promise.all([
      readGlobal(payload, 'company-details', as),
      readGlobal(payload, 'header-footer', as),
      readGlobal(payload, 'brand', as),
      readGlobal(payload, 'search-tracking', { ...as, server: true }),
      readGlobal(payload, 'site-text', as),
    ])
    return { company, headerFooter, brand, searchTracking, siteText }
  },
  services: (payload: Payload, as: Reader) => readList(payload, 'services', { ...as, sort: 'position' }),
  posts: (payload: Payload, as: Reader) => readList(payload, 'posts', { ...as, sort: '-publishedOn' }),
  testimonials: (payload: Payload, as: Reader) => readList(payload, 'testimonials', { ...as, sort: 'createdAt' }),
  'legal-pages': (payload: Payload, as: Reader) => readList(payload, 'legal-pages', as),
  /** REQ-080: admin-only in Payload, so read with its rules off. Only the addresses are kept. */
  redirects: async (payload: Payload) =>
    (await payload.find({ collection: 'redirects', overrideAccess: true, depth: 0, limit: 0, pagination: false })).docs.map(
      ({ from, to, permanent }) => ({ from, to, permanent: permanent !== false }),
    ),
}

export type PartName = keyof typeof parts
export type Part<N extends PartName> = Awaited<ReturnType<(typeof parts)[N]>>
