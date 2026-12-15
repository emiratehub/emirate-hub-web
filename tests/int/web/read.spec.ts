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

it('REQ-010: the website reads Search and tracking on the server, while its API stays closed to visitors', async () => {
  await cms.payload.updateGlobal({ slug: 'search-tracking', data: { siteName: 'Emirate Hub', defaultTitle: 'Title', defaultDescription: 'Description' } as never })
  expect(await readGlobal(cms.payload, 'search-tracking', { server: true })).not.toBeNull()
  expect((await cms.call('GET', '/globals/search-tracking')).status).toBe(403)
})

it('REQ-010: pictures linked from published content arrive with their address, while the image list stays closed', async () => {
  const sharp = (await import('sharp')).default
  const data = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#ff0000' } }).png().toBuffer()
  const image = await cms.payload.create({ collection: 'media', data: { alt: 'A red square' }, file: { data, name: 'red.png', mimetype: 'image/png', size: data.length } })
  await cms.payload.create({ collection: 'services', data: { title: 'Pictured', webName: 'pictured', type: 'offer', position: 4, image: image.id, _status: 'published' } as never })
  const read = await readOne(cms.payload, 'services', 'pictured')
  expect(read?.image).toMatchObject({ alt: 'A red square', url: expect.stringContaining('/api/media/file/') })
  expect((await cms.call('GET', '/media')).status).toBe(403)
})
