import type { Field, PayloadRequest } from 'payload'
import { z } from 'zod'

import { siteUrl } from '../../../web/seo'
import { DESCRIPTION_LIMIT, previewOf, TITLE_LIMIT } from '../../search-preview'
import { LISTS, PAGES } from './content'
import { asUser, log, refuse, text, type Tool } from './kit'

/**
 * REQ-096 (ADR-0031 Q111): a search and writing check Claude runs before publishing or scheduling. It only warns:
 * publishing stays the person's call, as in the admin. Titles and descriptions are measured the way the admin's
 * Google preview measures them (REQ-081).
 */
type List = keyof typeof LISTS
type Page = keyof typeof PAGES
const listNames = Object.keys(LISTS) as [List, ...List[]]
const pageNames = Object.keys(PAGES) as [Page, ...Page[]]
type Data = Record<string, unknown>

export const DESCRIPTION_MIN = 70
export const POST_MIN_WORDS = 300
export const LONG_SENTENCE = 35
export const LONG_PARAGRAPH = 150

/** Where each page's search title and description come from when its own boxes are empty (as in src/cms/fields/seo.ts). */
const SOURCES: Record<string, { title?: string[]; description?: string; path: string; home?: boolean }> = {
  services: { title: ['title'], description: 'description', path: '/services/{webName}' },
  posts: { title: ['title'], description: 'excerpt', path: '/blog/{webName}' },
  'legal-pages': { title: ['title'], path: '/{webName}' },
  home: { path: '/', home: true },
  about: { title: ['hero.title', 'hero.highlight'], path: '/about' },
  'services-page': { title: ['hero.title', 'hero.highlight'], path: '/services' },
  'blog-page': { title: ['hero.title', 'hero.highlight'], path: '/blog' },
}

const at = (doc: Data, path: string) => path.split('.').reduce<unknown>((value, key) => (value as Data | undefined)?.[key], doc)
const str = (value: unknown) => (typeof value === 'string' ? value : '')

type Node = { type?: string; tag?: string; text?: string; children?: Node[]; fields?: { url?: string }; value?: unknown }

/** Plain text, headings, links and paragraphs of a rich text value. */
export const readRichText = (value: unknown) => {
  const out = { headings: [] as number[], links: [] as { text: string; url: string }[], paragraphs: [] as string[] }
  const textOf = (node: Node): string => (node.text ?? '') + (node.children ?? []).map(textOf).join('')
  const walk = (node: Node) => {
    if (node.type === 'heading' && node.tag) out.headings.push(Number(node.tag.slice(1)))
    if (node.type === 'link' || node.type === 'autolink') out.links.push({ text: textOf(node).trim(), url: str(node.fields?.url) })
    const block = node.type === 'paragraph' || node.type === 'listitem' || node.type === 'quote'
    const hasBlocks = node.children?.some((c) => c.type === 'paragraph' || c.type === 'list' || c.type === 'listitem')
    if (block && !hasBlocks) {
      const t = textOf(node).trim()
      if (t) out.paragraphs.push(t)
    }
    node.children?.forEach(walk)
  }
  const root = (value as { root?: Node } | null)?.root
  if (root) walk(root)
  return out
}

const words = (t: string) => t.split(/\s+/).filter(Boolean).length
const sentences = (t: string) => t.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean)
const quote = (t: string) => {
  const w = t.split(/\s+/)
  return w.length > 10 ? `"${w.slice(0, 10).join(' ')}…"` : `"${t}"`
}
const PLACEHOLDER = /\b(lorem ipsum|todo|tbd|xxx+)\b|\[insert|\[add /i
const VAGUE_LINK = /^(click here|here|read more|more|this|link)$/i

/** Every picture used anywhere in a document read at depth 1, with its description. */
const picturesIn = (value: unknown, found = new Map<string, string>()) => {
  if (Array.isArray(value)) value.forEach((v) => picturesIn(v, found))
  else if (value && typeof value === 'object') {
    const v = value as Data
    if (typeof v.filename === 'string' && typeof v.mimeType === 'string' && v.id) found.set(String(v.id), str(v.alt).trim())
    else Object.values(v).forEach((child) => picturesIn(child, found))
  }
  return found
}

/** Required boxes at the top of a list or page that are empty. The fallback when the fields' own rules weren't run. */
const emptyRequired = (fields: Field[], doc: Data): string[] =>
  fields.flatMap((f): string[] => {
    if ('name' in f && 'required' in f && f.required) {
      return isEmpty(doc[f.name]) ? [f.name] : []
    }
    if ((f.type === 'row' || f.type === 'collapsible') && 'fields' in f) return emptyRequired(f.fields, doc)
    return []
  })

type Rule = (value: unknown, options: Data) => Promise<string | true> | string | true

const isEmpty = (value: unknown) => value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)

/**
 * #289: the fields whose own publishing rule (Payload's validate) fails on this draft, with the rule's message when the
 * field isn't simply empty. It catches rules like a main service's picture, which `required` alone doesn't show.
 * Read at depth 0, as Payload validates IDs, not loaded documents. Fields in groups, arrays and blocks aren't checked.
 */
export const fieldsThatStopPublishing = async (fields: Field[], doc: Data, req: PayloadRequest, extra: Data): Promise<string[]> => {
  const out: string[] = []
  for (const f of fields) {
    if ((f.type === 'row' || f.type === 'collapsible') && 'fields' in f) out.push(...(await fieldsThatStopPublishing(f.fields, doc, req, extra)))
    if (!('name' in f) || f.type === 'group' || !('validate' in f) || typeof f.validate !== 'function') continue
    const condition = f.admin && 'condition' in f.admin ? f.admin.condition : undefined
    if (condition && !condition(doc as never, doc as never, { user: req.user } as never)) continue
    const rule = f.validate as unknown as Rule
    const options = { ...f, ...extra, data: doc, siblingData: doc, req, t: req.t, operation: 'update', event: 'submit', path: [f.name], preferences: { fields: {} } }
    // A rule that can't run here is the CMS's to judge when publishing.
    const result = await Promise.resolve()
      .then(() => rule(doc[f.name], options))
      .catch(() => true as const)
    if (result === true) continue
    out.push(isEmpty(doc[f.name]) || /required/i.test(String(result)) ? f.name : `${f.name} (${result})`)
  }
  return out
}

export type CheckInput = {
  slug: string
  doc: Data
  fields: Field[]
  titleEnding?: string | null
  defaults?: { title?: string; description?: string }
  /** From fieldsThatStopPublishing. Without it, only `required` fields that are empty are named. */
  stopsPublishing?: string[]
}

/** The warnings for one item or page. Pure, so it can be tested on its own. */
export const checkContent = ({ slug, doc, fields, titleEnding, defaults, stopsPublishing }: CheckInput) => {
  const warnings: string[] = []
  const source = SOURCES[slug]
  let search: ReturnType<typeof previewOf> | undefined
  if (source) {
    const seo = (doc.seo ?? {}) as Data
    const fallbackTitle = source.home ? defaults?.title : (source.title ?? []).map((p) => str(at(doc, p))).filter(Boolean).join(' ')
    const fallbackDescription = source.description ? str(at(doc, source.description)) : source.home ? defaults?.description : ''
    search = previewOf({
      title: str(seo.title),
      description: str(seo.description),
      fallbackTitle,
      fallbackDescription,
      path: source.path.replace('{webName}', str(doc.webName)),
      siteUrl: siteUrl(),
      titleEnding,
      home: source.home,
    })
    if (!search.title) warnings.push('Search title: empty. Fill the title or SEO → Search title.')
    else if (search.titleTooLong) warnings.push(`Search title: ${search.titleLength} characters with the ending; Google may cut it after ${TITLE_LIMIT}. Set a shorter SEO → Search title.`)
    if (!search.description) warnings.push('Search description: empty, so Google picks its own text. Write one of 70 to 160 characters in SEO → Search description.')
    else if (search.descriptionTooLong) warnings.push(`Search description: ${search.descriptionLength} characters; Google may cut it after ${DESCRIPTION_LIMIT}.`)
    else if (search.descriptionLength < DESCRIPTION_MIN) warnings.push(`Search description: only ${search.descriptionLength} characters; aim for 70 to 160.`)
    if (seo.hideFromSearch === true) warnings.push('Hidden from search engines (SEO → Hide from search engines is on).')
  }

  for (const [id, alt] of picturesIn(doc)) if (!alt) warnings.push(`Picture ${id} has no description (alt text). Fix it with updateImageAlt.`)

  const missing = stopsPublishing ?? emptyRequired(fields, doc)
  if (missing.length) warnings.push(`Publishing will be refused until these are filled in or fixed: ${missing.join(', ')}.`)

  let wordCount: number | undefined
  const rich = fields.filter((f) => f.type === 'richText').map((f) => readRichText(doc[(f as { name: string }).name]))
  for (const body of rich) {
    const all = body.paragraphs.join(' ')
    wordCount = (wordCount ?? 0) + words(all)
    let last = 1
    for (const level of body.headings) {
      if (level > last + 1) warnings.push(`Headings skip a level (heading ${last} straight to heading ${level}). Use ## before ###.`)
      last = level
    }
    if (words(all) > 400 && body.headings.length === 0) warnings.push('Long text with no headings: add ## headings so it is easy to scan.')
    for (const link of body.links) {
      if (/^http:\/\//i.test(link.url)) warnings.push(`Link to ${link.url} uses http, not https.`)
      if (VAGUE_LINK.test(link.text)) warnings.push(`Link text "${link.text}" doesn't say where it goes. Name the page instead.`)
    }
    const long = body.paragraphs.flatMap(sentences).filter((s) => words(s) > LONG_SENTENCE)
    if (long.length) warnings.push(`${long.length} sentence(s) over ${LONG_SENTENCE} words, for example ${quote(long[0])}. Split them.`)
    const longParagraphs = body.paragraphs.filter((p) => words(p) > LONG_PARAGRAPH)
    if (longParagraphs.length) warnings.push(`${longParagraphs.length} paragraph(s) over ${LONG_PARAGRAPH} words, for example ${quote(longParagraphs[0])}.`)
  }
  if (slug === 'posts' && wordCount !== undefined && wordCount < POST_MIN_WORDS)
    warnings.push(`Only ${wordCount} words; blog posts do better with at least ${POST_MIN_WORDS}.`)

  const placeholders = new Set<string>()
  const scan = (value: unknown) => {
    if (typeof value === 'string') {
      const m = value.match(PLACEHOLDER)
      if (m) placeholders.add(m[0])
    } else if (Array.isArray(value)) value.forEach(scan)
    else if (value && typeof value === 'object') Object.values(value).forEach(scan)
  }
  scan(doc)
  if (placeholders.size) warnings.push(`Looks like placeholder text: ${[...placeholders].map((p) => `"${p}"`).join(', ')}.`)

  return {
    googleTitle: search?.title,
    googleDescription: search?.description,
    words: wordCount,
    warnings,
    note: 'These are warnings only; publishing is the person’s call. Also read the text yourself for clarity, tone, spelling and facts, and say what you would change.',
  }
}

const settingsFor = async (req: PayloadRequest) => {
  const [search, company] = await Promise.all([
    req.payload.findGlobal({ slug: 'search-tracking', depth: 0, overrideAccess: true, req }),
    req.payload.findGlobal({ slug: 'company-details', depth: 0, overrideAccess: true, req }),
  ])
  const s = search as unknown as Data
  return {
    titleEnding: str(s.titleEnding) || str((company as unknown as Data).name) || undefined,
    defaults: { title: str(s.defaultTitle), description: str(s.defaultDescription) },
  }
}

export const checkTools: Tool[] = [
  {
    name: 'checkContent',
    description:
      'Checks an item or page before it is published or scheduled: the title and description Google will show and their lengths, empty required fields, pictures with no description, headings, links, long sentences and paragraphs, word count and placeholder text. It only warns. Run it before publish or schedule, and after it, read the text yourself for clarity, tone, spelling and facts.',
    parameters: {
      list: z.enum(listNames).optional().describe('A list, with id'),
      id: z.string().optional(),
      page: z.enum(pageNames).optional().describe('Or a page'),
    },
    handler: async (args, req) => {
      const { list, id, page } = args as { list?: List; id?: string; page?: Page }
      const settings = await settingsFor(req)
      if (page && !list) {
        const doc = (await req.payload.findGlobal({ slug: page, draft: true, depth: 1, ...asUser(req) })) as unknown as Data
        const raw = (await req.payload.findGlobal({ slug: page, draft: true, depth: 0, ...asUser(req) })) as unknown as Data
        const fields = req.payload.config.globals.find((g) => g.slug === page)!.fields
        const stopsPublishing = await fieldsThatStopPublishing(fields, raw, req, { global: page })
        log(req, 'checkContent', 'ok', page)
        return text(checkContent({ slug: page, doc, fields, stopsPublishing, ...settings }))
      }
      if (!list || !id || page) return refuse('Give either a list and an id, or a page.')
      const doc = (await req.payload.findByID({ collection: list, id, draft: true, depth: 1, ...asUser(req) })) as unknown as Data
      const raw = (await req.payload.findByID({ collection: list, id, draft: true, depth: 0, ...asUser(req) })) as unknown as Data
      const fields = req.payload.collections[list].config.fields
      const stopsPublishing = await fieldsThatStopPublishing(fields, raw, req, { id, collectionSlug: list })
      log(req, 'checkContent', 'ok', id)
      return text(checkContent({ slug: list, doc, fields, stopsPublishing, ...settings }))
    },
  },
]
