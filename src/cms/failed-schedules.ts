import { createLocalReq, Forbidden, type CollectionSlug, type GlobalSlug, type Payload, type TypedUser, type Where } from 'payload'

import { recordDismissed } from './action-log/schedules'

/** ADR-0029 Q55: a scheduled publish or unpublish that failed, as the admin dashboard lists it. */
export type FailedSchedule = {
  id: string
  action: 'Publish' | 'Unpublish'
  /** The item's title, or the page's name. */
  item: string
  /** The name of the person who scheduled it. */
  by: string
  /** When it was due, as an ISO date. */
  due: string
  reason: string
}

type Job = {
  id: string | number
  input?: {
    type?: 'publish' | 'unpublish'
    doc?: { relationTo: CollectionSlug; value: string }
    global?: GlobalSlug
    user?: { relationTo: CollectionSlug; value: string }
  }
  waitUntil?: string
  createdAt: string
  error?: unknown
  log?: { state?: string; error?: unknown }[]
}

const messageIn = (error: unknown): string | null => {
  if (!error) return null
  if (typeof error === 'string') return error
  if (typeof error === 'object' && 'message' in error && typeof error.message === 'string') return error.message
  return null
}

const reasonOf = (job: Job) =>
  messageIn(job.error) ?? [...(job.log ?? [])].reverse().map((entry) => messageIn(entry.error)).find(Boolean) ?? 'No reason was given.'

const FAILED: Where[] = [{ taskSlug: { equals: 'schedulePublish' } }, { hasError: { equals: true } }]

const titleOf = async (payload: Payload, input: NonNullable<Job['input']>) => {
  if (input.global) return payload.config.globals.find((g) => g.slug === input.global)?.label?.toString() ?? input.global
  if (!input.doc) return 'Unknown item'
  const { relationTo, value } = input.doc
  const doc = (await payload.findByID({ collection: relationTo, id: value, depth: 0, draft: true, overrideAccess: true, disableErrors: true })) as Record<
    string,
    unknown
  > | null
  const field = payload.collections[relationTo]?.config.admin?.useAsTitle ?? 'id'
  return doc && typeof doc[field] === 'string' ? (doc[field] as string) : 'An item that was deleted'
}

const nameOf = async (payload: Payload, user: NonNullable<Job['input']>['user']) => {
  if (!user) return 'Someone'
  const found = (await payload.findByID({ collection: user.relationTo, id: user.value, depth: 0, overrideAccess: true, disableErrors: true })) as {
    name?: string
    email?: string
  } | null
  return found?.name || found?.email || 'A deleted account'
}

/** Q55: the scheduled runs that failed, newest first. */
export const failedSchedules = async (payload: Payload): Promise<FailedSchedule[]> => {
  const { docs } = await payload.find({ collection: 'payload-jobs', where: { and: FAILED }, sort: '-updatedAt', limit: 50, depth: 0, overrideAccess: true })
  return Promise.all(
    (docs as unknown as Job[]).map(async (job) => ({
      id: String(job.id),
      action: job.input?.type === 'unpublish' ? ('Unpublish' as const) : ('Publish' as const),
      item: job.input ? await titleOf(payload, job.input) : 'Unknown item',
      by: await nameOf(payload, job.input?.user),
      due: job.waitUntil ?? job.createdAt,
      reason: reasonOf(job),
    })),
  )
}

/** Q55: only an admin can dismiss a failed run, and only a failed one. */
export const dismissFailedSchedule = async (payload: Payload, user: TypedUser | null, id: string) => {
  if ((user as { role?: string } | null)?.role !== 'admin') throw new Forbidden()
  // #176 (ADR-0029 Q65): the dismissal is recorded in the action log, as the admin who did it.
  const req = await createLocalReq({ user: user ?? undefined }, payload)
  const { docs } = await payload.delete({ collection: 'payload-jobs', where: { and: [{ id: { equals: id } }, ...FAILED] }, overrideAccess: true, req })
  for (const job of docs as unknown as Job[]) await recordDismissed(req, job)
}
