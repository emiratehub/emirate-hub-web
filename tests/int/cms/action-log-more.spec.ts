import { createLocalReq, type PayloadRequest } from 'payload'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { schedulePublishWithLog } from '../../../src/cms/action-log/schedules'
import { dismissFailedSchedule } from '../../../src/cms/failed-schedules'
import { addStaff, type Cms, startCms } from './helpers'

type Entry = { action: string; area: string; item?: string; person: string; fields?: string[]; values?: { field: string; before?: string; after?: string }[] }

let cms: Cms
let boss: Awaited<ReturnType<typeof addStaff>>['boss']
let serviceId: string

const reqAs = async (email: string | null): Promise<PayloadRequest> => {
  if (!email) return createLocalReq({}, cms.payload)
  const { docs } = await cms.payload.find({ collection: 'users', where: { email: { equals: email } }, depth: 0 })
  return createLocalReq({ user: { ...docs[0], collection: 'users' } as never }, cms.payload)
}
const entries = async () =>
  (await cms.payload.find({ collection: 'action-log', sort: 'createdAt', pagination: false })).docs as unknown as Entry[]
const clear = () => cms.payload.db.deleteMany({ collection: 'action-log', where: {} })
const DUE = new Date('2027-01-05T05:00:00.000Z') // 9:00 in Dubai

beforeAll(async () => {
  cms = await startCms()
  ;({ boss } = await addStaff(cms))
  const service = { title: 'Visas', type: 'main', position: 1, _status: 'draft' }
  serviceId = (await boss('POST', '/services?draft=true', service)).body.doc.id
})
afterAll(() => cms?.stop())
beforeEach(clear)

it('REQ-050, REQ-079 (#176): setting and cancelling a scheduled publish are recorded, with when', async () => {
  const req = await reqAs('ed@example.com')
  const doc = { relationTo: 'services' as const, value: serviceId }
  const made = await schedulePublishWithLog({ req, type: 'publish', doc, date: DUE } as never)
  expect(made).not.toHaveProperty('error')
  const { docs } = await cms.payload.find({ collection: 'payload-jobs', where: { taskSlug: { equals: 'schedulePublish' } }, depth: 0 })
  await schedulePublishWithLog({ req: await reqAs('boss@example.com'), deleteID: docs[0].id } as never)
  expect(await entries()).toMatchObject([
    { action: 'scheduled', area: 'Services', item: 'Visas', person: 'Ed (ed@example.com)', fields: ['Publish on 5 Jan 2027, 09:00 (Dubai)'] },
    { action: 'schedule cancelled', area: 'Services', item: 'Visas', person: 'Boss (boss@example.com)', fields: ['Publish on 5 Jan 2027, 09:00 (Dubai)'] },
  ])
})

it('REQ-050, REQ-079 (#176): a page schedule names the page', async () => {
  await schedulePublishWithLog({ req: await reqAs('boss@example.com'), type: 'publish', global: 'about', date: DUE } as never)
  expect(await entries()).toMatchObject([{ action: 'scheduled', area: 'About page', fields: ['Publish on 5 Jan 2027, 09:00 (Dubai)'] }])
})

it('REQ-050 (#176): nobody signed out can schedule, and a refused schedule is not recorded', async () => {
  await expect(schedulePublishWithLog({ req: await reqAs(null), type: 'publish', global: 'about', date: DUE } as never)).rejects.toThrow()
  expect(await entries()).toEqual([])
})

it('REQ-050, REQ-079 (#176): dismissing a failed schedule is recorded', async () => {
  const { id: edId } = (await cms.payload.find({ collection: 'users', where: { email: { equals: 'ed@example.com' } } })).docs[0]
  await cms.payload.jobs.queue({
    task: 'schedulePublish',
    input: { type: 'unpublish', global: 'about', user: { relationTo: 'users', value: edId } },
    waitUntil: new Date(Date.now() - 60_000),
  } as never)
  await cms.payload.jobs.run()
  const { docs } = await cms.payload.find({ collection: 'payload-jobs', where: { hasError: { equals: true } }, depth: 0 })
  await clear()
  const user = await cms.payload.find({ collection: 'users', where: { email: { equals: 'boss@example.com' } } })
  await dismissFailedSchedule(cms.payload, user.docs[0], String(docs[0].id))
  expect(await entries()).toMatchObject([{ action: 'failed schedule dismissed', area: 'About page', person: 'Boss (boss@example.com)' }])
})

it('REQ-050 (#176): a redirect change keeps the old and new values, and a deleted redirect keeps what it was', async () => {
  const { id } = (await boss('POST', '/redirects', { from: '/old-visas', to: '/services/visa', permanent: true })).body.doc
  await clear()
  await boss('PATCH', `/redirects/${id}`, { to: '/services/visas' })
  await boss('DELETE', `/redirects/${id}`)
  const [changed, deleted] = await entries()
  expect(changed).toMatchObject({ action: 'changed', values: [{ field: 'To', before: '/services/visa', after: '/services/visas' }] })
  expect(deleted.action).toBe('deleted')
  expect(deleted.values).toEqual(expect.arrayContaining([
    expect.objectContaining({ field: 'From', before: '/old-visas' }),
    expect.objectContaining({ field: 'To', before: '/services/visas' }),
  ]))
})

it('REQ-050 (#176): an account change keeps old and new values, never a password', async () => {
  const { docs } = await cms.payload.find({ collection: 'users', where: { email: { equals: 'ed@example.com' } } })
  await boss('PATCH', `/users/${docs[0].id}`, { name: 'Edward', password: 'four camels at sunrise' })
  const all = await entries()
  const values = all.find((e) => e.action === 'changed')?.values
  expect(values).toHaveLength(1)
  expect(values).toMatchObject([{ field: 'Full name', before: 'Ed', after: 'Edward' }])
  expect(JSON.stringify(all)).not.toContain('camels')
})

it('REQ-050 (#176): lists with Versions keep no values in the log, since Versions has them', async () => {
  await boss('PATCH', `/services/${serviceId}?draft=true`, { title: 'Visa services', _status: 'draft' })
  const [entry] = await entries()
  expect(entry.fields).toEqual(['Title'])
  expect(entry.values ?? []).toEqual([])
})
