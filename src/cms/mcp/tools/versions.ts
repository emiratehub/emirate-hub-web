import type { CollectionSlug, GlobalSlug, PayloadRequest } from 'payload'
import { z } from 'zod'

import { LISTS, PAGES } from './content'
import { asUser, log, refuse, text, type Tool } from './kit'
import { dubaiTime } from './publishing'

/**
 * REQ-094 (ADR-0031 Q113): an item's or page's saved versions, and putting an earlier one back. It comes back as a
 * draft where the list has drafts, so nothing changes on the website until someone publishes it.
 */
type List = keyof typeof LISTS
type Page = keyof typeof PAGES
const listNames = Object.keys(LISTS) as [List, ...List[]]
const pageNames = Object.keys(PAGES) as [Page, ...Page[]]
type Data = Record<string, unknown>

const SYSTEM = ['id', 'createdAt', 'updatedAt', 'deletedAt', '_status', 'globalType']
const withoutSystem = (data: Data) => Object.fromEntries(Object.entries(data).filter(([k]) => !SYSTEM.includes(k)))

const isGroup = (value: unknown): value is Data => typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * A save only changes the fields it is given, so a field the old version left empty would keep today's value.
 * This gives every field today's copy has and the old version lacks, as empty, inside groups too.
 */
export const asWhole = (version: Data, current: Data): Data => {
  const whole: Data = { ...version }
  for (const [key, now] of Object.entries(current)) {
    if (SYSTEM.includes(key)) continue
    if (!(key in version) || version[key] === undefined) whole[key] = Array.isArray(now) ? [] : null
    else if (isGroup(now) && isGroup(version[key])) whole[key] = asWhole(version[key] as Data, now)
  }
  return whole
}

const target = {
  list: z.enum(listNames).optional().describe('A list, with id'),
  id: z.string().optional(),
  page: z.enum(pageNames).optional().describe('Or a page'),
}
type Target = { list?: List; id?: string; page?: Page }

const check = (req: PayloadRequest, { list, id, page }: Target) => {
  if (page && !list) return { page }
  if (list && id && !page) {
    if (!req.payload.collections[list].config.versions) return `${LISTS[list].label} keep no versions.`
    return { list, id }
  }
  return 'Give either a list and an id, or a page.'
}
const hasDrafts = (req: PayloadRequest, list: CollectionSlug) => Boolean(req.payload.collections[list].config.versions?.drafts)

type Version = { id: string | number; parent?: unknown; updatedAt: string; latest?: boolean; version: Data & { _status?: string } }

export const versionTools: Tool[] = [
  {
    name: 'listVersions',
    description:
      'Lists the saved versions of an item or page, newest first, with when each was saved and whether it was published or a draft. Use restoreVersion to put one back.',
    parameters: target,
    handler: async (args, req) => {
      const what = check(req, args as Target)
      if (typeof what === 'string') return refuse(what)
      const options = { depth: 0, limit: 20, sort: '-updatedAt', ...asUser(req) } as const
      const { docs } = (
        'page' in what
          ? await req.payload.findGlobalVersions({ slug: what.page as GlobalSlug, ...options })
          : await req.payload.findVersions({ collection: what.list, where: { parent: { equals: what.id } }, ...options })
      ) as unknown as { docs: Version[] }
      log(req, 'listVersions', `ok ${docs.length}`, 'page' in what ? what.page : what.id)
      return text(
        docs.map((v) => ({
          versionId: v.id,
          saved: dubaiTime(v.updatedAt),
          status: v.version._status,
          current: v.latest ? true : undefined,
        })),
      )
    },
  },
  {
    name: 'restoreVersion',
    description:
      'Puts an earlier version of an item or page back, by its versionId from listVersions. It comes back as a draft where the list has drafts, so the website only changes once it is published.',
    parameters: { ...target, versionId: z.string() },
    handler: async (args, req) => {
      const { versionId } = args as { versionId: string }
      const what = check(req, args as Target)
      if (typeof what === 'string') return refuse(what)

      if ('page' in what) {
        const slug = what.page as GlobalSlug
        const found = (await req.payload.findGlobalVersionByID({ slug, id: versionId, depth: 0, ...asUser(req) })) as unknown as Version | null
        if (!found) return refuse('No version with that ID on this page. Use listVersions.')
        const current = (await req.payload.findGlobal({ slug, draft: true, depth: 0, ...asUser(req) })) as unknown as Data
        const data = asWhole(withoutSystem(found.version), withoutSystem(current))
        await req.payload.updateGlobal({ slug, data: { ...data, _status: 'draft' } as never, draft: true, depth: 0, ...asUser(req) })
        log(req, 'restoreVersion', 'draft', what.page)
        return text({ result: 'Restored as a draft. The website still shows the published version until it is published.' })
      }

      const found = (await req.payload.findVersionByID({ collection: what.list, id: versionId, depth: 0, ...asUser(req) })) as unknown as Version | null
      if (!found || String(found.parent) !== what.id) return refuse('No version with that ID for this item. Use listVersions.')
      const drafts = hasDrafts(req, what.list)
      const current = (await req.payload.findByID({ collection: what.list, id: what.id, draft: drafts, depth: 0, ...asUser(req) })) as unknown as Data
      const data = asWhole(withoutSystem(found.version), withoutSystem(current))
      await req.payload.update({
        collection: what.list,
        id: what.id,
        data: { ...data, ...(drafts && { _status: 'draft' }) } as never,
        draft: drafts,
        depth: 0,
        ...asUser(req),
      })
      log(req, 'restoreVersion', drafts ? 'draft' : 'saved', what.id)
      return text({
        id: what.id,
        result: drafts ? 'Restored as a draft. The website still shows the published version until it is published.' : 'Restored. It is on the website now.',
      })
    },
  },
]
