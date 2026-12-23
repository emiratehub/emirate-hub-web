import { after } from 'next/server'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Payload, PayloadRequest } from 'payload'

/**
 * ADR-0033: the CMS owns services and offers; the CRM keeps a copy. After every final change to a
 * service, at start-up and once a day, the CMS sends the CRM its whole published list, in order.
 * The CRM makes its copy exactly that list (adds, updates, turns off what is gone, never deletes),
 * so sending it again is harmless and a missed send is fixed by the next one.
 */

/** The CRM's address for the list, from the same setting the enquiry form uses. */
export const crmServicesUrl = (): string | null => {
  const base = (process.env.BACKEND_API_URL || '').replace(/\/+$/, '')
  if (!base) return null
  return base.endsWith('/api') ? `${base}/v1/website/services` : `${base}/api/v1/website/services`
}

export type CrmService = {
  slug: string
  title: string
  type: 'main' | 'additional' | 'offer'
  tag?: string
  description?: string
}

const TYPE_ORDER = { main: 0, additional: 1, offer: 2 } as const

/** Every published service and offer, main ones first, then additional, then offers, each by position. */
export const publishedServices = async (payload: Payload): Promise<CrmService[]> => {
  const { docs } = await payload.find({
    collection: 'services',
    where: { _status: { equals: 'published' } },
    draft: false,
    limit: 1000,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  return docs
    .filter((d) => d.webName && d.title)
    .sort((a, b) => TYPE_ORDER[a.type] - TYPE_ORDER[b.type] || (a.position ?? 0) - (b.position ?? 0))
    .map((d) => ({
      slug: d.webName as string,
      title: d.title,
      type: d.type,
      ...(d.tag ? { tag: d.tag.slice(0, 60) } : {}),
      ...(d.description ? { description: d.description.slice(0, 2000) } : {}),
    }))
}

let queue: Promise<unknown> = Promise.resolve()

/**
 * Sends the list. Never throws: a failure is logged, and the next change, start-up or daily send
 * puts it right. Sends run one after another, so an older list can't arrive after a newer one.
 */
export const sendServicesToCrm = (payload: Payload): Promise<boolean> => {
  const run = queue.then(async () => {
    const url = crmServicesUrl()
    const key = process.env.CRM_LEAD_KEY
    if (!url || !key) {
      payload.logger.warn('Services were not sent to the CRM: BACKEND_API_URL or CRM_LEAD_KEY is not set.')
      return false
    }
    try {
      const services = await publishedServices(payload)
      if (!services.length) {
        payload.logger.warn('Services were not sent to the CRM: nothing is published.')
        return false
      }
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'content-type': 'application/json', 'x-website-key': key },
        body: JSON.stringify({ services }),
        signal: AbortSignal.timeout(15_000),
      })
      if (!res.ok) {
        payload.logger.error(`SERVICES WERE NOT SENT TO THE CRM: it answered ${res.status}. The next change or the daily send tries again.`)
        return false
      }
      return true
    } catch (error) {
      payload.logger.error({ err: error, msg: 'SERVICES WERE NOT SENT TO THE CRM: it could not be reached. The next change or the daily send tries again.' })
      return false
    }
  })
  queue = run
  return run
}

/** Lets several changes in a row share one send, and lets the save become final first. */
const SETTLE_MS = 300
let timer: ReturnType<typeof setTimeout> | undefined
let settled: Promise<void> = Promise.resolve()
let markSettled = () => {}

/** Resolves once every send asked for so far has finished. For scripts and tests. */
export const servicesSent = async () => {
  await settled
  await queue
}

/**
 * Payload runs these hooks before the save is final. Inside the website, `after` waits for the
 * response, which comes once the save is final. Outside it (a script, the scheduler or a test),
 * a short wait does.
 */
const sendOnceFinal = (req: PayloadRequest) => {
  if (req.context.savesDraft || req.context.skipCrmServices) return
  try {
    after(() => sendServicesToCrm(req.payload))
    return
  } catch {
    // Not inside a website request.
  }
  if (!timer) settled = new Promise((resolve) => (markSettled = resolve))
  clearTimeout(timer)
  timer = setTimeout(() => {
    timer = undefined
    void sendServicesToCrm(req.payload).finally(markSettled)
  }, SETTLE_MS)
}

export const sendServicesAfterChange: CollectionAfterChangeHook = ({ doc, req }) => {
  sendOnceFinal(req)
  return doc
}

export const sendServicesAfterDelete: CollectionAfterDeleteHook = ({ doc, req }) => {
  sendOnceFinal(req)
  return doc
}

const DAY_MS = 24 * 60 * 60 * 1000
let daily: ReturnType<typeof setInterval> | undefined

/** At start-up and then once a day, as a safety net for a send that was missed. */
export const startDailyServicesSend = (payload: Payload) => {
  void sendServicesToCrm(payload)
  if (daily) clearInterval(daily)
  daily = setInterval(() => void sendServicesToCrm(payload), DAY_MS)
  daily.unref?.()
}
