import { getUpcomingScheduledPublishHandler } from '@payloadcms/ui/utilities/schedulePublishHandler'
import type { CollectionSlug, GlobalSlug, PayloadRequest } from 'payload'
import { z } from 'zod'

import { schedulePublishWithLog } from '../../action-log/schedules'
import { LISTS, PAGES } from './content'
import { asUser, log, refuse, text, type Tool } from './kit'

/**
 * REQ-089, REQ-090 (ADR-0031 P19): publish, schedule, unpublish and the bin, through the same rules and
 * functions as the admin's buttons. There is no tool that deletes anything for good.
 */
type List = keyof typeof LISTS
type Page = keyof typeof PAGES
const listNames = Object.keys(LISTS) as [List, ...List[]]
const pageNames = Object.keys(PAGES) as [Page, ...Page[]]

const hasDrafts = (req: PayloadRequest, list: CollectionSlug) => Boolean(req.payload.collections[list].config.versions?.drafts)
const hasBin = (req: PayloadRequest, list: CollectionSlug) => Boolean(req.payload.collections[list].config.trash)

const DUBAI = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' })
export const dubaiTime = (date: Date | string) => `${DUBAI.format(new Date(date))} (Dubai)`

/** "2027-01-05 09:30" in Dubai time (GMT+4 all year) → the moment. Null if it isn't a real time. */
export const fromDubaiTime = (value: string) => {
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/)
  if (!m) return null
  const [year, month, day, hour, minute] = m.slice(1).map(Number)
  const date = new Date(Date.UTC(year, month - 1, day, hour - 4, minute))
  // A day or hour that doesn't exist (30 February, 25:00) would roll over into another one.
  const dubai = new Date(date.getTime() + 4 * 3_600_000)
  const same = dubai.getUTCFullYear() === year && dubai.getUTCMonth() === month - 1 && dubai.getUTCDate() === day && dubai.getUTCHours() === hour
  return same && minute < 60 ? date : null
}

const target = {
  list: z.enum(listNames).optional().describe('A list, with id'),
  id: z.string().optional(),
  page: z.enum(pageNames).optional().describe('Or a page'),
}
type Target = { list?: List; id?: string; page?: Page }

/** The item or page a call is about, or why the call doesn't make sense. */
const resolve = (req: PayloadRequest, { list, id, page }: Target) => {
  if (page && !list) return { global: page as GlobalSlug }
  if (list && id && !page) {
    if (!hasDrafts(req, list)) return `${LISTS[list].label} have no drafts: every save is live already.`
    return { doc: { relationTo: list as CollectionSlug, value: id } }
  }
  return 'Give either a list and an id, or a page.'
}

const serverFunctionArgs = (req: PayloadRequest) => ({ req, importMap: {} })

export const publishingTools: Tool[] = [
  {
    name: 'publish',
    description:
      'Puts the latest draft of an item or page on the website now. The website checks it first, the same as the admin’s Publish button, and says which fields to fix if it is not ready.',
    parameters: target,
    handler: async (args, req) => {
      const what = resolve(req, args as Target)
      if (typeof what === 'string') return refuse(what)
      if (what.global) {
        const current = await req.payload.findGlobal({ slug: what.global, draft: true, depth: 0, ...asUser(req) })
        await req.payload.updateGlobal({ slug: what.global, data: { ...current, _status: 'published' } as never, depth: 0, ...asUser(req) })
      } else {
        const { relationTo, value } = what.doc
        const current = await req.payload.findByID({ collection: relationTo, id: value, draft: true, depth: 0, ...asUser(req) })
        await req.payload.update({ collection: relationTo, id: value, data: { ...current, _status: 'published' } as never, depth: 0, ...asUser(req) })
      }
      log(req, 'publish', 'ok', String(what.global ?? what.doc.value))
      return text({ result: 'Published: it is on the website now.' })
    },
  },
  {
    name: 'unpublish',
    description: 'Takes an item off the website and keeps it as a draft, so it can be published again later. Pages cannot be unpublished.',
    parameters: { list: z.enum(listNames), id: z.string() },
    handler: async (args, req) => {
      const { list, id } = args as { list: List; id: string }
      if (!hasDrafts(req, list)) return refuse(`${LISTS[list].label} have no drafts, so they can't be unpublished. Use moveToBin if it should go.`)
      await req.payload.update({ collection: list, id, data: { _status: 'draft' } as never, depth: 0, ...asUser(req) })
      log(req, 'unpublish', 'ok', id)
      return text({ id, result: 'Unpublished: it is a draft now and no longer on the website.' })
    },
  },
  {
    name: 'schedule',
    description:
      'Sets a time, in Dubai time, to publish or unpublish an item or page, the same as the admin’s Schedule button. The website checks the item again at that time; if it is not ready then, the problem shows on the admin dashboard.',
    parameters: {
      ...target,
      action: z.enum(['publish', 'unpublish']).default('publish'),
      when: z.string().describe('Dubai time, as YYYY-MM-DD HH:mm, for example 2027-01-05 09:30'),
    },
    handler: async (args, req) => {
      const { action, when } = args as Target & { action: 'publish' | 'unpublish'; when: string }
      const what = resolve(req, args as Target)
      if (typeof what === 'string') return refuse(what)
      if (action === 'unpublish' && what.global) return refuse('Pages cannot be unpublished.')
      const date = fromDubaiTime(when)
      if (!date) return refuse('Give the time as YYYY-MM-DD HH:mm in Dubai time, for example 2027-01-05 09:30.')
      if (date.getTime() < Date.now() + 60_000) return refuse(`${dubaiTime(date)} is not in the future. To do it now, use ${action}.`)
      const result = (await schedulePublishWithLog({ ...serverFunctionArgs(req), type: action, date, timezone: 'Asia/Dubai', ...what } as never)) as {
        error?: string
      } | undefined
      if (result?.error) return refuse(`The website refused this: ${result.error}`)
      log(req, 'schedule', action, String(what.global ?? what.doc.value))
      return text({ result: `${action === 'publish' ? 'Publishes' : 'Unpublishes'} on ${dubaiTime(date)}.` })
    },
  },
  {
    name: 'listSchedules',
    description: 'Shows the times set to publish or unpublish an item or page, with the ID to cancel each.',
    parameters: target,
    handler: async (args, req) => {
      const { list, id, page } = args as Target
      const what = resolve(req, { list, id, page })
      if (typeof what === 'string') return refuse(what)
      const jobs = (await getUpcomingScheduledPublishHandler({
        ...serverFunctionArgs(req),
        ...(what.global ? { globalSlug: what.global } : { collectionSlug: what.doc.relationTo, id: what.doc.value }),
      } as never)) as { id: string | number; input: { type: string }; waitUntil: string }[]
      log(req, 'listSchedules', `ok ${jobs.length}`)
      return text(jobs.map((job) => ({ scheduleId: job.id, action: job.input.type, when: dubaiTime(job.waitUntil) })))
    },
  },
  {
    name: 'cancelSchedule',
    description: 'Cancels a time set to publish or unpublish, by the scheduleId from listSchedules.',
    parameters: { scheduleId: z.string() },
    handler: async (args, req) => {
      const { scheduleId } = args as { scheduleId: string }
      const result = (await schedulePublishWithLog({ ...serverFunctionArgs(req), deleteID: scheduleId } as never)) as { error?: string } | undefined
      if (result?.error) return refuse(`The website refused this: ${result.error}`)
      log(req, 'cancelSchedule', 'ok', scheduleId)
      return text({ result: 'Cancelled.' })
    },
  },
  {
    name: 'moveToBin',
    description:
      'Moves an item to the bin: it leaves the website and can be restored. Nothing is deleted for good through Claude; only a person in the admin can empty the bin.',
    parameters: { list: z.enum(listNames), id: z.string() },
    handler: async (args, req) => {
      const { list, id } = args as { list: List; id: string }
      if (!hasBin(req, list)) return refuse(`${LISTS[list].label} have no bin. Ask an admin to remove it in the admin.`)
      await req.payload.update({ collection: list, id, data: { deletedAt: new Date().toISOString() } as never, depth: 0, ...asUser(req) })
      log(req, 'moveToBin', 'ok', id)
      return text({ id, result: 'Moved to the bin. restoreFromBin brings it back.' })
    },
  },
  {
    name: 'restoreFromBin',
    description: 'Brings an item back from the bin, as a draft where the list has drafts.',
    parameters: { list: z.enum(listNames), id: z.string() },
    handler: async (args, req) => {
      const { list, id } = args as { list: List; id: string }
      if (!hasBin(req, list)) return refuse(`${LISTS[list].label} have no bin.`)
      const data = { deletedAt: null, ...(hasDrafts(req, list) && { _status: 'draft' }) }
      await req.payload.update({ collection: list, id, data: data as never, trash: true, depth: 0, ...asUser(req) })
      log(req, 'restoreFromBin', 'ok', id)
      return text({ id, result: hasDrafts(req, list) ? 'Restored as a draft.' : 'Restored. It is on the website now.' })
    },
  },
]
