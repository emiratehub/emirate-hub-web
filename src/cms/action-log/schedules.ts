import type { CollectionSlug, GlobalSlug, Payload, PayloadRequest, ServerFunction } from 'payload'
import { UnauthorizedError } from 'payload'
import { schedulePublishHandler, type SchedulePublishHandlerArgs } from '@payloadcms/ui/utilities/schedulePublishHandler'

import { type Entry, record } from './record'

type Target = { type?: string; doc?: { relationTo: CollectionSlug; value: string | number }; global?: GlobalSlug }

const DUBAI = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' })

const labelText = (label: unknown, fallback: string) => (typeof label === 'string' ? label : fallback)

/** What a schedule is for, as an action log entry names it (#176, ADR-0029 Q65). */
export const scheduleEntry = async (
  payload: Payload,
  { type = 'publish', doc, global }: Target,
  due: Date | string | undefined,
): Promise<Omit<Entry, 'action'>> => {
  const when = due ? `${type === 'unpublish' ? 'Unpublish' : 'Publish'} on ${DUBAI.format(new Date(due))} (Dubai)` : undefined
  const fields = when ? [when] : undefined
  if (global) {
    const config = payload.config.globals.find((g) => g.slug === global)
    return { area: labelText(config?.label, global), fields }
  }
  if (!doc) return { area: 'Unknown', fields }
  const config = payload.collections[doc.relationTo]?.config
  const found = (await payload.findByID({ collection: doc.relationTo, id: doc.value, depth: 0, draft: true, overrideAccess: true, disableErrors: true })) as Record<
    string,
    unknown
  > | null
  const title = found?.[config?.admin?.useAsTitle ?? 'id']
  return {
    area: labelText(config?.labels?.plural, doc.relationTo),
    item: typeof title === 'string' ? title : String(doc.value),
    itemId: String(doc.value),
    fields,
  }
}

type Job = { id: string | number; input?: Target; waitUntil?: string; taskSlug?: string }

const findJob = (req: PayloadRequest, id: string | number) =>
  req.payload.db.findOne<Job>({ collection: 'payload-jobs', where: { id: { equals: id } }, req })

/**
 * #176 (ADR-0029 Q65): the admin's "Schedule" button, with an action log entry for each schedule set or
 * cancelled. Payload saves schedules straight to the database, so its hooks can't see them.
 * Used in place of Payload's own `schedule-publish` server function, which skips the sign-in check for
 * replacements, so it is checked here first.
 */
export const schedulePublishWithLog: ServerFunction<SchedulePublishHandlerArgs> = async (args) => {
  const { req, deleteID } = args
  if (!req.user) throw new UnauthorizedError()
  const job = deleteID ? await findJob(req, deleteID) : null
  const result = (await schedulePublishHandler(args)) as { error?: string } | undefined
  if (result?.error) return result
  if (deleteID) {
    if (job?.taskSlug === 'schedulePublish' && job.input) {
      await record(req, { action: 'schedule cancelled', ...(await scheduleEntry(req.payload, job.input, job.waitUntil)) })
    }
  } else {
    await record(req, { action: 'scheduled', ...(await scheduleEntry(req.payload, args, args.date)) })
  }
  return result
}

/** #176: a failed schedule an admin dismissed from the dashboard. */
export const recordDismissed = async (req: PayloadRequest, job: Job) => {
  if (job.input) await record(req, { action: 'failed schedule dismissed', ...(await scheduleEntry(req.payload, job.input, job.waitUntil)) })
}
