import type { CollectionSlug, Field, GlobalSlug, PayloadRequest } from 'payload'
import { z } from 'zod'

import { asUser, log, refuse, text, type Tool } from './kit'
import { fromMarkdown, MARKDOWN_HELP, richTextFields, toMarkdown } from './rich-text'

/**
 * REQ-088 (ADR-0031 P18): the content Claude may change, and how each list names its items. Settings (Brand,
 * Search and tracking, Company details, Header and footer), accounts and lead statuses are left out on purpose (P20).
 * Who may do what inside these is decided by the CMS's own access rules, as the signed-in person.
 */
export const LISTS = {
  services: { label: 'Services', title: 'title' },
  posts: { label: 'Blog posts', title: 'title' },
  'legal-pages': { label: 'Legal pages (privacy, terms)', title: 'title' },
  testimonials: { label: 'Testimonials', title: 'name' },
  categories: { label: 'Blog categories', title: 'title' },
  authors: { label: 'Blog authors', title: 'name' },
  redirects: { label: 'Redirects (admins only): old web address to new', title: 'from' },
} as const satisfies Partial<Record<CollectionSlug, { label: string; title: string }>>

export const PAGES = {
  home: 'Home page',
  about: 'About page',
  'services-page': 'Services page',
  'blog-page': 'Blog page',
  'site-text': 'Site text: words used on every page (buttons, cookie banner, enquiry form, footer)',
} as const satisfies Partial<Record<GlobalSlug, string>>

type List = keyof typeof LISTS
type Page = keyof typeof PAGES
const listNames = Object.keys(LISTS) as [List, ...List[]]
const pageNames = Object.keys(PAGES) as [Page, ...Page[]]

/** Kept by the CMS itself, so never sent back in a change. */
const SYSTEM = new Set(['id', 'createdAt', 'updatedAt', 'deletedAt', '_status', 'globalType', 'usedAt'])

type Data = Record<string, unknown>
const isObject = (value: unknown): value is Data => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Groups merge field by field. A list (array) is replaced as a whole, and null empties a field. */
export const mergeChanges = (current: unknown, changes: unknown): unknown => {
  if (!isObject(current) || !isObject(changes)) return changes
  const merged: Data = { ...current }
  for (const [key, value] of Object.entries(changes)) merged[key] = mergeChanges(current[key], value)
  return merged
}

const withoutSystem = (doc: Data) => Object.fromEntries(Object.entries(doc).filter(([key]) => !SYSTEM.has(key)))

/** A short, plain description of the fields, made from the CMS's own settings, so it never drifts from them. */
export const describeFields = (fields: Field[]): Data => {
  const out: Data = {}
  for (const field of fields) {
    if ('hidden' in field && field.hidden) continue
    if (field.admin && 'hidden' in field.admin && field.admin.hidden) continue
    if (field.type === 'ui' || field.type === 'join') continue
    if (field.type === 'tabs') {
      for (const tab of field.tabs) Object.assign(out, 'name' in tab && tab.name ? { [tab.name]: describeFields(tab.fields) } : describeFields(tab.fields))
      continue
    }
    if (field.type === 'row' || field.type === 'collapsible') {
      Object.assign(out, describeFields(field.fields))
      continue
    }
    if (!('name' in field) || SYSTEM.has(field.name)) continue
    const label = typeof field.label === 'string' ? field.label : undefined
    const description = typeof field.admin?.description === 'string' ? field.admin.description : undefined
    const base: Data = { type: field.type, ...(label && { label }), ...(description && { description }) }
    if ('required' in field && field.required) base.required = true
    if ('maxLength' in field && field.maxLength) base.maxLength = field.maxLength
    if ('options' in field && Array.isArray(field.options))
      base.options = field.options.map((o) => (typeof o === 'string' ? o : o.value))
    if (field.type === 'relationship' || field.type === 'upload') {
      base.relationTo = field.relationTo
      if ('hasMany' in field && field.hasMany) base.hasMany = true
      base.value = 'the ID (from listItems or searchImages)'
    }
    if (field.type === 'richText') base.write = MARKDOWN_HELP
    if (field.type === 'group') base.fields = describeFields(field.fields)
    if (field.type === 'array') base.eachRow = describeFields(field.fields)
    if (field.type === 'blocks') base.blocks = Object.fromEntries(field.blocks.map((b) => [b.slug, describeFields(b.fields)]))
    out[field.name] = base
  }
  return out
}

const collectionConfig = (req: PayloadRequest, list: List) => req.payload.collections[list].config
const globalConfig = (req: PayloadRequest, page: Page) => req.payload.config.globals.find((g) => g.slug === page)!

const status = (publish: boolean | undefined) => (publish ? 'published' : 'draft')
const saved = (publish: boolean | undefined) =>
  publish ? 'Published: it is on the website now.' : 'Saved as a draft. The website still shows the published version until it is published.'

/** Lists without drafts (categories, authors, redirects) go live on every save. */
const hasDrafts = (req: PayloadRequest, list: List) => Boolean(req.payload.collections[list].config.versions?.drafts)
const saveOptions = (req: PayloadRequest, list: List, publish: boolean | undefined) =>
  hasDrafts(req, list) ? { status: status(publish), draft: !publish, result: saved(publish) } : { draft: false, result: 'Saved. It is on the website now.' }

/** Formatted text goes out as Markdown. */
const readable = async (req: PayloadRequest, list: List, doc: Data) => {
  const out = { ...doc }
  for (const name of richTextFields(req, list)) if (out[name]) out[name] = await toMarkdown(req, list, name, out[name])
  return out
}

/** Markdown comes in for formatted text. Returns the data, or the reason it can't be saved. */
const writable = async (req: PayloadRequest, list: List, data: Data): Promise<Data | string> => {
  const out = { ...data }
  for (const name of richTextFields(req, list)) {
    if (typeof out[name] !== 'string') continue
    const converted = await fromMarkdown(req, list, name, out[name])
    if ('error' in converted) return `${name}: ${converted.error}`
    out[name] = converted.content
  }
  return out
}

export const contentTools: Tool[] = [
  {
    name: 'describe',
    description:
      'Shows what can be changed in a list or page: every field with its label, type, limits and choices. Call it before creating or changing something you have not seen yet.',
    parameters: {
      list: z.enum(listNames).optional().describe('A list, such as "services"'),
      page: z.enum(pageNames).optional().describe('A page, such as "home"'),
    },
    handler: async (args, req) => {
      const { list, page } = args as { list?: List; page?: Page }
      if (!list && !page)
        return text({ lists: Object.fromEntries(listNames.map((l) => [l, LISTS[l].label])), pages: PAGES })
      const fields = list ? collectionConfig(req, list).fields : globalConfig(req, page!).fields
      log(req, 'describe', 'ok')
      return text(describeFields(fields))
    },
  },
  {
    name: 'listItems',
    description: 'Lists the items in a list (newest change first): ID, name, web address part, and whether it is published or a draft.',
    parameters: {
      list: z.enum(listNames),
      search: z.string().max(100).optional().describe('Only items whose name contains this'),
    },
    handler: async (args, req) => {
      const { list, search } = args as { list: List; search?: string }
      const title = LISTS[list].title
      const { docs } = await req.payload.find({
        collection: list,
        draft: true,
        depth: 0,
        limit: 100,
        sort: '-updatedAt',
        where: search ? { [title]: { like: search } } : undefined,
        ...asUser(req),
      })
      log(req, 'listItems', `ok ${docs.length}`)
      return text(
        docs.map((doc) => {
          const d = doc as unknown as Data
          return { id: d.id, name: d[title], webName: d.webName, status: d._status, updatedAt: d.updatedAt }
        }),
      )
    },
  },
  {
    name: 'getItem',
    description: 'Reads one item in full, including any unpublished changes. Linked items and pictures show as IDs, and formatted text (a post or legal page) as Markdown.',
    parameters: { list: z.enum(listNames), id: z.string() },
    handler: async (args, req) => {
      const { list, id } = args as { list: List; id: string }
      const doc = await req.payload.findByID({ collection: list, id, draft: true, depth: 0, ...asUser(req) })
      log(req, 'getItem', 'ok', id)
      return text(await readable(req, list, doc as unknown as Data))
    },
  },
  {
    name: 'createItem',
    description:
      'Adds an item to a list. Saved as a draft unless publish is true. Call describe first to see the fields; required ones are needed to publish.',
    parameters: {
      list: z.enum(listNames),
      data: z.record(z.string(), z.unknown()).describe('The fields, as describe shows them'),
      publish: z.boolean().optional().describe('True to put it on the website straight away'),
    },
    handler: async (args, req) => {
      const { list, data, publish } = args as { list: List; data: Data; publish?: boolean }
      const ready = await writable(req, list, withoutSystem(data))
      if (typeof ready === 'string') return refuse(ready)
      const save = saveOptions(req, list, publish)
      const doc = await req.payload.create({
        collection: list,
        data: { ...ready, ...(save.status && { _status: save.status }) } as never,
        draft: save.draft,
        depth: 0,
        ...asUser(req),
      })
      log(req, 'createItem', save.status ?? 'saved', doc.id)
      return text({ id: doc.id, result: save.result })
    },
  },
  {
    name: 'updateItem',
    description:
      'Changes an item. Send only the fields to change: groups are merged field by field, but a repeating list (such as FAQs or steps) is replaced as a whole, so send all its rows. Saved as a draft unless publish is true; publishing also publishes any earlier unpublished changes.',
    parameters: {
      list: z.enum(listNames),
      id: z.string(),
      changes: z.record(z.string(), z.unknown()),
      publish: z.boolean().optional(),
    },
    handler: async (args, req) => {
      const { list, id, changes, publish } = args as { list: List; id: string; changes: Data; publish?: boolean }
      const ready = await writable(req, list, withoutSystem(changes))
      if (typeof ready === 'string') return refuse(ready)
      const current = (await req.payload.findByID({ collection: list, id, draft: true, depth: 0, ...asUser(req) })) as unknown as Data
      const data = withoutSystem(mergeChanges(current, ready) as Data)
      for (const name of richTextFields(req, list)) if (name in ready) data[name] = ready[name] // Replaced whole, never merged.
      const save = saveOptions(req, list, publish)
      await req.payload.update({
        collection: list,
        id,
        data: { ...data, ...(save.status && { _status: save.status }) } as never,
        draft: save.draft,
        depth: 0,
        ...asUser(req),
      })
      log(req, 'updateItem', save.status ?? 'saved', id)
      return text({ id, result: save.result })
    },
  },
  {
    name: 'getPage',
    description: 'Reads a page or Site text in full, including any unpublished changes.',
    parameters: { page: z.enum(pageNames) },
    handler: async (args, req) => {
      const { page } = args as { page: Page }
      const doc = await req.payload.findGlobal({ slug: page, draft: true, depth: 0, ...asUser(req) })
      log(req, 'getPage', 'ok', page)
      return text(doc)
    },
  },
  {
    name: 'updatePage',
    description:
      'Changes a page or Site text. Send only the fields to change: sections (groups) are merged field by field, but a repeating list (such as FAQs or slides) is replaced as a whole, so send all its rows. Saved as a draft unless publish is true; publishing also publishes any earlier unpublished changes.',
    parameters: {
      page: z.enum(pageNames),
      changes: z.record(z.string(), z.unknown()),
      publish: z.boolean().optional(),
    },
    handler: async (args, req) => {
      const { page, changes, publish } = args as { page: Page; changes: Data; publish?: boolean }
      const current = (await req.payload.findGlobal({ slug: page, draft: true, depth: 0, ...asUser(req) })) as unknown as Data
      const data = withoutSystem(mergeChanges(current, withoutSystem(changes)) as Data)
      await req.payload.updateGlobal({
        slug: page,
        data: { ...data, _status: status(publish) } as never,
        draft: !publish,
        depth: 0,
        ...asUser(req),
      })
      log(req, 'updatePage', status(publish), page)
      return text({ page, result: saved(publish) })
    },
  },
  {
    name: 'searchImages',
    description: 'Finds pictures already in the CMS by their description (alt text) or file name. Use the ID for a picture field or a [[picture:ID]] line. Claude cannot upload pictures: ask the person to add one in the admin.',
    parameters: { search: z.string().max(100).optional() },
    handler: async (args, req) => {
      const { search } = args as { search?: string }
      const { docs } = await req.payload.find({
        collection: 'media',
        depth: 0,
        limit: 30,
        sort: '-updatedAt',
        where: search ? { or: [{ alt: { like: search } }, { filename: { like: search } }] } : undefined,
        ...asUser(req),
      })
      log(req, 'searchImages', `ok ${docs.length}`)
      return text(docs.map((d) => ({ id: d.id, alt: d.alt, filename: d.filename, width: d.width, height: d.height, url: d.url })))
    },
  },
  {
    name: 'updateImageAlt',
    description: 'Changes a picture’s description (alt text): what screen readers say and search engines read. Describe what the picture shows, in one short sentence.',
    parameters: { id: z.string(), alt: z.string().min(1).max(250) },
    handler: async (args, req) => {
      const { id, alt } = args as { id: string; alt: string }
      await req.payload.update({ collection: 'media', id, data: { alt }, depth: 0, ...asUser(req) })
      log(req, 'updateImageAlt', 'ok', id)
      return text({ id, result: 'Saved. It is on the website now.' })
    },
  },
]

