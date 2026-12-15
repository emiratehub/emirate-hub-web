import { afterAll, beforeAll, expect, it } from 'vitest'

import { readGlobal, readList, readOne } from '../../../src/web/read'
import { type Cms, startCms } from '../cms/helpers'

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
  const make = (webName: string, position: number, _status: string) =>
    cms.payload.create({ collection: 'services', data: { title: webName, webName, type: 'offer', position, _status } as never, draft: _status === 'draft' })
  await make('second', 2, 'published')
  await make('first', 1, 'published')
  await make('hidden', 3, 'draft')
})
afterAll(() => cms?.stop())

it('REQ-010: visitors get only published items, in their order', async () => {
  const services = await readList(cms.payload, 'services', { sort: 'position' })
  expect(services.map((s) => s.webName)).toEqual(['first', 'second'])
})

it('REQ-010: one item by web name, and nothing for a draft or an unknown name', async () => {
  expect((await readOne(cms.payload, 'services', 'first'))?.title).toBe('first')
  expect(await readOne(cms.payload, 'services', 'hidden')).toBeNull()
  expect(await readOne(cms.payload, 'services', 'nope')).toBeNull()
})

it('REQ-010: a page that was never published reads as nothing', async () => {
  expect(await readGlobal(cms.payload, 'home')).toBeNull()
})
