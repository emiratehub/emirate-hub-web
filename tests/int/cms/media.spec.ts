import { crc32, deflateSync } from 'node:zlib'

import sharp from 'sharp'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'

import { type Cms, startCms } from './helpers'

const PASSWORD = 'three camels at sunset'

let cms: Cms
let admin: Awaited<ReturnType<Cms['as']>>
let editor: typeof admin
let picture: Buffer<ArrayBuffer>

beforeAll(async () => {
  cms = await startCms()
  for (const role of ['admin', 'editor'] as const) {
    const data = { email: `${role}@example.com`, password: PASSWORD, name: 'Test Person', role }
    await cms.payload.create({ collection: 'users', data })
  }
  admin = await cms.as('admin@example.com', PASSWORD)
  editor = await cms.as('editor@example.com', PASSWORD)
  picture = await image('png')
})
afterAll(() => cms?.stop())

const image = async (format: 'avif' | 'jpeg' | 'png' | 'webp') => {
  const create = { width: 600, height: 400, channels: 3, background: 'teal' } as const
  return Buffer.from(await sharp({ create }).toFormat(format).toBuffer())
}
const form = (file: Buffer<ArrayBuffer> | string, name: string, type: string, alt?: string) => {
  const body = new FormData()
  body.set('file', new File([file], name, { type }))
  body.set('_payload', JSON.stringify({ alt }))
  return body
}
const upload = async (alt = 'A teal rectangle') =>
  (await editor('POST', '/media', form(picture, 'teal.png', 'image/png', alt))).body.doc
const view = (filename: string) => cms.request(`/api/media/file/${filename}`)

it.each([undefined, '', '   '])('REQ-013: refuses an image with alt text "%s"', async (alt) => {
  const res = await editor('POST', '/media', form(picture, 'teal.png', 'image/png', alt))
  expect(res.status).toBe(400)
})

it.each(['png', 'jpeg', 'webp', 'avif'] as const)('REQ-013: accepts a %s with alt text', async (format) => {
  const file = await image(format)
  const body = form(file, `teal.${format}`, `image/${format}`, 'A teal rectangle')
  const res = await editor('POST', '/media', body)
  expect(res.status).toBe(201)
  expect(res.body.doc).toMatchObject({ alt: 'A teal rectangle', width: 600, height: 400 })
})

it('REQ-013: alt text cannot be removed later', async () => {
  const { id } = await upload()
  expect((await editor('PATCH', `/media/${id}`, { alt: ' ' })).status).toBe(400)
})

it.each([
  ['an SVG', '<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>', 'a.svg', 'image/svg+xml'],
  ['an SVG renamed to .png', '<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>', 'a.png', 'image/png'],
  ['a web page renamed to .png', '<html><script>alert(1)</script></html>', 'b.png', 'image/png'],
  ['a PDF', '%PDF-1.4', 'c.pdf', 'application/pdf'],
])('refuses %s', async (_, content, name, type) => {
  expect((await editor('POST', '/media', form(content, name, type, 'Alt text'))).status).toBe(400)
})

it.each(['jpeg', 'png', 'webp', 'avif'] as const)('removes the location and phone model from a %s', async (format) => {
  const exif = {
    IFD0: { Make: 'PhoneCo' },
    IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '25/1 12/1 0/1' },
  }
  const photo = Buffer.from(await sharp(picture).withExif(exif).toFormat(format).toBuffer())
  expect((await sharp(photo).metadata()).exif).toBeDefined()

  const body = form(photo, `phone.${format}`, `image/${format}`, 'A teal wall')
  const { doc } = (await editor('POST', '/media', body)).body
  const saved = Buffer.from(await (await view(doc.filename)).arrayBuffer())
  const details = await sharp(saved).metadata()
  expect(details).toMatchObject({ width: 600, height: 400 })
  expect([details.exif, details.xmp, details.iptc]).toEqual([undefined, undefined, undefined])
  expect(saved.includes('PhoneCo')).toBe(false)
})

it('keeps a photo the right way up', async () => {
  // Phones often save a photo sideways, with a hidden note saying how to turn it.
  const sideways = Buffer.from(await sharp(picture).withMetadata({ orientation: 6 }).jpeg().toBuffer())
  const body = form(sideways, 'sideways.jpg', 'image/jpeg', 'A teal wall')
  expect((await editor('POST', '/media', body)).body.doc).toMatchObject({ width: 400, height: 600 })
})

it('keeps an animation moving', async () => {
  const frames = await Promise.all(['teal', 'red'].map((background) =>
    sharp({ create: { width: 60, height: 40, channels: 3, background } }).png().toBuffer()))
  const moving = Buffer.from(await sharp(frames, { join: { animated: true } }).webp().toBuffer())
  const { doc } = (await editor('POST', '/media', form(moving, 'moving.webp', 'image/webp', 'Colours'))).body
  const saved = Buffer.from(await (await view(doc.filename)).arrayBuffer())
  expect((await sharp(saved).metadata()).pages).toBe(2)
})

it('refuses a damaged picture with a clear message', async () => {
  const res = await editor('POST', '/media', form(picture.subarray(0, 60), 'cut.png', 'image/png', 'Alt'))
  expect(res.status).toBe(400)
  expect(res.body.errors[0].message).toMatch(/couldn't be read/)
})

it.each([
  ['page.html', 'page.png'],
  ['photo.jfif', 'photo.png'], // A name some Windows downloads get.
  ['no-ending', 'no-ending.png'],
])('names a picture called %s after what it is', async (name, expected) => {
  const { body } = await editor('POST', '/media', form(picture, name, 'image/png', 'Alt text'))
  // REQ-071: the name also carries a fingerprint of the contents.
  const named = new RegExp(`^${expected.replace(/\.(\w+)$/, '-[0-9a-f]{8}\\.$1')}$`)
  expect(body.doc.filename).toMatch(named)
  // It can't be renamed afterwards either.
  const renamed = await editor('PATCH', `/media/${body.doc.id}`, { filename: 'page.html' })
  expect(renamed.body.doc.filename).toBe(body.doc.filename)
})

it('REQ-013: a refused replacement leaves the old picture alone', async () => {
  const { id, filename } = await upload()
  const bad = [
    form(picture, 'new.png', 'image/png', ' '),
    form('<html></html>', 'new.png', 'image/png', 'Alt text'),
  ]
  for (const body of bad) expect((await editor('PATCH', `/media/${id}`, body)).status).toBe(400)
  expect((await view(filename)).status).toBe(200)
})

/** A 115-byte PNG that claims to be 12,000 × 12,000: its header, and only the first row of the picture. */
const pngClaiming = (width: number, height: number) => {
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), data])))
    return Buffer.concat([length, Buffer.from(type), data, crc])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8) // 8 bits, colour, no interlace.
  const firstRow = deflateSync(Buffer.alloc(1 + width * 3))
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  return Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', firstRow), chunk('IEND', Buffer.alloc(0))])
}

it('REQ-013: refuses a small file with huge dimensions before opening it', async () => {
  // C4: checks that the picture is never decoded, not how long the refusal takes.
  const decoded = vi.spyOn(sharp.prototype, 'toBuffer')
  try {
    const res = await editor('POST', '/media', form(pngClaiming(12_000, 12_000), 'huge.png', 'image/png', 'Alt text'))
    expect(decoded).not.toHaveBeenCalled()
    expect(res.status).toBe(400)
    expect(res.body.errors[0].message).toMatch(/50 megapixels/)
  } finally {
    decoded.mockRestore()
  }
})

it("does no work on a stranger's file", async () => {
  // A file that can't be read would give 400 if it were opened.
  const res = await cms.call('POST', '/media', form('not a picture', 'a.png', 'image/png', 'Alt'))
  expect(res.status).toBe(403)
})

it('refuses a file over 10 MB', async () => {
  const big = Buffer.concat([picture, Buffer.alloc(10 * 1024 * 1024)])
  expect((await editor('POST', '/media', form(big, 'big.png', 'image/png', 'Alt'))).status).toBe(413)
})

it('does not fetch pictures from other addresses', async () => {
  const body = { alt: 'Alt text', url: 'http://127.0.0.1:27018/a.png', filename: 'a.png' }
  expect((await editor('POST', '/media', body)).status).toBeGreaterThanOrEqual(400)
  const pasted = await editor('GET', '/media/paste-url?src=http://127.0.0.1:27018/a.png')
  expect(pasted.status).toBeGreaterThanOrEqual(400)
})

it('a stranger can view an image, but not list, add or change images', async () => {
  const { id, filename, sizes } = await upload()
  for (const name of [filename, sizes.thumbnail.filename]) {
    const res = await view(name)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toMatch(/^image\//)
  }
  expect((await cms.call('GET', '/media')).status).toBe(403)
  expect((await cms.call('POST', '/media', form(picture, 'x.png', 'image/png', 'Alt'))).status).toBe(403)
  expect((await cms.call('PATCH', `/media/${id}`, { alt: 'Changed' })).status).toBe(403)
  expect((await cms.call('DELETE', `/media/${id}`)).status).toBe(403)
})

it('an editor can bin and restore an image, but not delete it for good', async () => {
  const { id, filename, sizes } = await upload()
  expect((await editor('DELETE', `/media/${id}`)).status).toBe(403)

  const binned = await editor('PATCH', `/media/${id}`, { deletedAt: new Date().toISOString() })
  expect(binned.status).toBe(200)
  expect((await view(filename)).status).toBe(403)
  expect((await view(sizes.thumbnail.filename)).status).toBe(403)
  expect((await editor('DELETE', `/media/${id}?trash=true`)).status).toBe(403)

  expect((await editor('PATCH', `/media/${id}?trash=true`, { deletedAt: null })).status).toBe(200)
  expect((await view(filename)).status).toBe(200)
})

it('an admin can delete an image for good', async () => {
  const { id, filename } = await upload()
  await admin('PATCH', `/media/${id}`, { deletedAt: new Date().toISOString() })
  expect((await admin('DELETE', `/media/${id}?trash=true`)).status).toBe(200)
  expect((await view(filename)).status).toBeGreaterThanOrEqual(403)
})
