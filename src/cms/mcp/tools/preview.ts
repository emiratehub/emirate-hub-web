import { z } from 'zod'

import { siteUrl } from '../../../web/seo'
import { previewUrl } from '../../preview'
import { LISTS, PAGES } from './content'
import { asUser, log, refuse, text, type Tool } from './kit'

/**
 * REQ-095 (ADR-0031 Q114): the same address as the admin's Preview button. It shows the latest draft to anyone signed
 * in to the CMS in that browser, and the published page to everyone else.
 */
type List = keyof typeof LISTS
type Page = keyof typeof PAGES
const listNames = Object.keys(LISTS) as [List, ...List[]]
const pageNames = Object.keys(PAGES) as [Page, ...Page[]]

export const previewTools: Tool[] = [
  {
    name: 'getPreviewLink',
    description:
      'Gives the link to preview an item or page as it will look, including unpublished changes. It works in a browser where the person is signed in to the emiratehub.ae admin; tell them so. Items without their own page (testimonials, categories) preview on the home page.',
    parameters: {
      list: z.enum(listNames).optional().describe('A list, with id'),
      id: z.string().optional(),
      page: z.enum(pageNames).optional().describe('Or a page'),
    },
    handler: async (args, req) => {
      const { list, id, page } = args as { list?: List; id?: string; page?: Page }
      if (page && !list) {
        log(req, 'getPreviewLink', 'ok', page)
        return text({ link: previewUrl(siteUrl(), page, {}), note: 'Open it where you are signed in to the admin.' })
      }
      if (!list || !id || page) return refuse('Give either a list and an id, or a page.')
      if (list === 'redirects') return refuse('Redirects have no page to preview.')
      const doc = await req.payload.findByID({ collection: list, id, draft: true, depth: 0, ...asUser(req) })
      log(req, 'getPreviewLink', 'ok', id)
      return text({ link: previewUrl(siteUrl(), list, doc as unknown as Record<string, unknown>), note: 'Open it where you are signed in to the admin.' })
    },
  },
]
