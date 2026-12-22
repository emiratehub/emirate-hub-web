import { existsSync } from 'node:fs'
import path from 'node:path'

import sharp from 'sharp'
import { afterAll, beforeAll, expect, it } from 'vitest'

import type { Media } from '../../../payload-types'
import { makeMissingSizes } from '../../../scripts/picture-sizes'
import { type Cms, startCms } from './helpers'

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

/** A picture uploaded before #129 added the smaller copies: only its thumbnail is there. */
const oldUpload = async (width: number) => {
  const data = await sharp({ create: { width, height: Math.round(width / 2), channels: 3, background: 'teal' } }).jpeg().toBuffer()
  const doc = (await cms.payload.create({ collection: 'media', data: { alt: 'Old' }, file: { data, mimetype: 'image/jpeg', name: `old-${width}.jpg`, size: data.length } })) as Media
  const sizes = doc.sizes as Record<string, unknown>
  await cms.payload.db.collections.media.updateOne({ _id: doc.id }, { $set: { sizes: { thumbnail: sizes.thumbnail } } })
  return doc
}

it('REQ-072 (#203): pictures uploaded before the smaller copies existed get them, and keep their own file', async () => {
  const wide = await oldUpload(2000)
  const small = await oldUpload(600)
  const first = await makeMissingSizes(cms.payload)
  expect(first.made.sort()).toEqual([wide.id, small.id].sort())

  const after = (await cms.payload.findByID({ collection: 'media', id: wide.id })) as Media
  expect(after.filename).toBe(wide.filename)
  expect(existsSync(path.join(cms.mediaDir, after.filename!))).toBe(true)
  const sizes = after.sizes as Record<string, { width?: number | null; filename?: string | null }>
  for (const width of [480, 768, 1080, 1280, 1920]) {
    expect(sizes[`w${width}`]?.width).toBe(width)
    expect(existsSync(path.join(cms.mediaDir, sizes[`w${width}`]!.filename!))).toBe(true)
  }
  // A small picture gets only the copies it is wide enough for.
  const smallSizes = ((await cms.payload.findByID({ collection: 'media', id: small.id })) as Media).sizes as Record<string, { filename?: string | null }>
  expect(smallSizes.w480?.filename).toBeTruthy()
  expect(smallSizes.w768?.filename ?? null).toBeNull()

  // Running it again changes nothing.
  expect((await makeMissingSizes(cms.payload)).made).toEqual([])
})
