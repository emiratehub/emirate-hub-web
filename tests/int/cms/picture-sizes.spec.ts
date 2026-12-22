import sharp from 'sharp'
import { afterAll, beforeAll, expect, it } from 'vitest'

import type { Media } from '../../../payload-types'
import { type Cms, startCms } from './helpers'

let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

const upload = async (width: number, height: number) => {
  const data = await sharp({ create: { width, height, channels: 3, background: 'teal' } }).jpeg().toBuffer()
  const file = { data, mimetype: 'image/jpeg', name: 'wide.jpg', size: data.length }
  return (await cms.payload.create({ collection: 'media', data: { alt: 'Wide' }, file })) as Media
}

it('REQ-072 (#251): an upload makes WebP copies 480, 768, 1080, 1280 and 1920 pixels wide', async () => {
  const doc = await upload(2400, 1200)
  const sizes = doc.sizes as Record<string, { width?: number | null; mimeType?: string | null; filename?: string | null }>
  for (const width of [480, 768, 1080, 1280, 1920]) {
    expect(sizes[`w${width}`]).toMatchObject({ width, mimeType: 'image/webp', filename: expect.stringMatching(/\.webp$/) })
  }
})

it('REQ-072: an upload wider than 2560 pixels is scaled down to 2560, keeping its shape', async () => {
  const doc = await upload(4000, 2000)
  expect(doc).toMatchObject({ width: 2560, height: 1280 })
})

it('REQ-072: a small upload is never enlarged', async () => {
  const doc = await upload(600, 300)
  expect(doc).toMatchObject({ width: 600, height: 300 })
  const sizes = doc.sizes as Record<string, { width?: number | null; filename?: string | null }>
  expect(sizes.w480?.width).toBe(480)
  expect(sizes.w1920?.filename ?? null).toBeNull()
})

it('REQ-072: every picture has a focus point, in the middle until an editor moves it', async () => {
  const doc = await upload(800, 400)
  expect(doc).toMatchObject({ focalX: 50, focalY: 50 })
})

it('REQ-072: picture places offer optional phone and tablet pictures; sharing pictures do not', () => {
  const fieldNames = (slug: string, kind: 'collections' | 'globals') => {
    const names: string[] = []
    const walk = (fields: unknown[]) =>
      fields.forEach((f) => {
        const field = f as { name?: string; fields?: unknown[]; tabs?: { fields: unknown[] }[] }
        if (field.name) names.push(field.name)
        if (field.fields) walk(field.fields)
        field.tabs?.forEach((t) => walk(t.fields))
      })
    const list = cms.payload.config[kind] as { slug: string; fields: unknown[] }[]
    walk(list.find((c) => c.slug === slug)?.fields ?? [])
    return names
  }
  expect(fieldNames('services', 'collections')).toEqual(expect.arrayContaining(['image', 'imagePhone', 'imageTablet']))
  expect(fieldNames('posts', 'collections')).toEqual(expect.arrayContaining(['image', 'imagePhone', 'imageTablet']))
  expect(fieldNames('home', 'globals')).toEqual(expect.arrayContaining(['images', 'imagesPhone', 'imagesTablet']))
  expect(fieldNames('brand', 'globals')).toEqual(expect.arrayContaining(['logo', 'logoPhone', 'logoTablet']))
  expect(fieldNames('about', 'globals')).toEqual(expect.arrayContaining(['topLeft', 'topLeftPhone', 'topLeftTablet']))
  expect(fieldNames('services', 'collections')).not.toContain('shareImagePhone')
  expect(fieldNames('search-tracking', 'globals')).not.toContain('defaultShareImagePhone')
})
