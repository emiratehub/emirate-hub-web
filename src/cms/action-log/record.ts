import type { Payload, PayloadRequest } from 'payload'

import type { ACTIONS } from '../collections/ActionLog'

export type Action = (typeof ACTIONS)[number]

export type Entry = {
  action: Action
  area: string
  item?: string
  itemId?: string
  /** Names of the changed fields. */
  fields?: string[]
  /** Old and new values, for lists with no Versions (#176). Never a password or secret. */
  values?: { field: string; before?: string; after?: string }[]
}

type Person = { name?: string | null; email?: string | null }

export const nameOf = ({ name, email }: Person) => (name ? `${name} (${email})` : String(email))

const twelveMonthsFromNow = () => {
  const date = new Date()
  date.setFullYear(date.getFullYear() + 1) // ADR-0021 C7
  return date.toISOString()
}

/**
 * Saves one entry as part of the change it describes, so neither is kept without the other.
 * The person is `req.context.actingAs` when set, such as "Content import". Otherwise it's whoever is
 * signed in, or "System" if nobody is, for example for `npm run create-admin`.
 */
/** The person an entry is written for. REQ-091 (ADR-0031 P21): a change made through Claude says so. */
export const personFor = (req: PayloadRequest, person?: Person) => {
  const who = person ?? req.user
  if (typeof req.context.actingAs === 'string') return req.context.actingAs
  if (!who) return 'System'
  const viaClaude = !person && (req.user as { _strategy?: string } | null)?._strategy === 'mcp-oauth'
  return viaClaude ? `${nameOf(who)} via Claude` : nameOf(who)
}

export const record = async (req: PayloadRequest, entry: Entry, person?: Person) => {
  const now = new Date().toISOString()
  try {
    // Straight to the database. If `payload.create` fails, it cancels the whole request's
    // transaction, and the rest of a bulk change is then saved without one.
    await req.payload.db.create({
      collection: 'action-log',
      data: {
        ...entry,
        person: personFor(req, person),
        expiresAt: twelveMonthsFromNow(),
        createdAt: now,
        updatedAt: now,
      },
      req,
    })
  } catch (error) {
    req.context.actionLogFailed = true // See `undoIfNotRecorded`.
    throw error
  }
}

/** Saves an entry about a failed sign-in. A problem here never changes what the person sees. */
export const recordFailedSignIn = async (
  payload: Payload,
  entry: Pick<Entry, 'action' | 'area'>,
  person?: Person,
) => {
  try {
    await payload.create({
      collection: 'action-log',
      data: {
        ...entry,
        person: person ? nameOf(person) : 'Unknown account',
        expiresAt: twelveMonthsFromNow(),
      },
      depth: 0,
    })
  } catch (err) {
    payload.logger.error({ err, msg: 'A failed sign-in could not be recorded in the action log.' })
  }
}
