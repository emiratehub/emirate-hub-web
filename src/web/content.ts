import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload, type Payload } from 'payload'

import { CONTENT_TAG } from '../cms/refresh'
import { readGlobal, readList, readOne } from './read'

/**
 * ADR-0026 W1: the website's only way to read content. Each read is kept until something is
 * published (REQ-010). If the database is down, the kept copy is still served (REQ-015).
 */
const cached = <A extends string[], R>(name: string, read: (payload: Payload, ...args: A) => Promise<R>) =>
  unstable_cache(async (...args: A) => read(await getPayload({ config }), ...args), ['content', process.env.CONTENT_BUILD ?? 'dev', name], {
    tags: [CONTENT_TAG],
  })

export const getHome = cached('home', (payload) => readGlobal(payload, 'home'))
export const getAbout = cached('about', (payload) => readGlobal(payload, 'about'))
export const getServicesPage = cached('services-page', (payload) => readGlobal(payload, 'services-page'))
export const getBlogPage = cached('blog-page', (payload) => readGlobal(payload, 'blog-page'))

/** Company details, header and footer, brand, and search and tracking: what every page needs. */
export const getSettings = cached('settings', async (payload) => {
  const [company, headerFooter, brand, searchTracking] = await Promise.all([
    readGlobal(payload, 'company-details'),
    readGlobal(payload, 'header-footer'),
    readGlobal(payload, 'brand'),
    readGlobal(payload, 'search-tracking', { server: true }),
  ])
  return { company, headerFooter, brand, searchTracking }
})

export const getServices = cached('services', (payload) => readList(payload, 'services', { sort: 'position' }))
export const getService = cached('service', (payload, webName: string) => readOne(payload, 'services', webName))
export const getPosts = cached('posts', (payload) => readList(payload, 'posts', { sort: '-publishedOn' }))
export const getPost = cached('post', (payload, webName: string) => readOne(payload, 'posts', webName))
export const getTestimonials = cached('testimonials', (payload) => readList(payload, 'testimonials', { sort: 'createdAt' }))
export const getLegalPages = cached('legal-pages', (payload) => readList(payload, 'legal-pages'))
