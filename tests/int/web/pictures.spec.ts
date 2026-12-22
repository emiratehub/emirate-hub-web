import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import sharp from 'sharp'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { GET } from '../../../app/(site)/pictures/[file]/route'
import { refreshed } from '../../../src/cms/refresh'
import { hashedName } from '../../../src/cms/picture-name'
import { pictureOf } from '../../../src/web/site'
import { addPicture, type Cms, startCms } from '../cms/helpers'

vi.mock('next/cache', () => ({ revalidateTag: () => {}, revalidatePath: () => {} }))

const ask = (file: string) => GET(new Request(`http://localhost:3000/pictures/${file}`), { params: Promise.resolve({ file }) })
const png = (colour: string) => sharp({ create: { width: 9, height: 9, channels: 3, background: colour } }).png().toBuffer()

afterEach(() => vi.unstubAllEnvs())

it('REQ-071: a picture file is named after its contents, so a different picture gets a different name', async () => {
  const red = await png('red')
  expect(hashedName('Office Front.png', red)).toMatch(/^Office-Front-[0-9a-f]{8}\.png$/)
  expect(hashedName('Office Front.png', red)).toBe(hashedName('Office Front.png', red))
  expect(hashedName('Office Front.png', await png('blue'))).not.toBe(hashedName('Office Front.png', red))
  expect(hashedName('../../etc/passwd.jpg', red)).toMatch(/^passwd-[0-9a-f]{8}\.jpg$/)
  expect(hashedName('مكتب.webp', red)).toMatch(/^image-[0-9a-f]{8}\.webp$/)
})

it('REQ-069: the website links a picture by its own address, not through Payload', () => {
  expect(pictureOf({ url: '/api/media/file/logo-1a2b3c4d.png', filename: 'logo-1a2b3c4d.png', alt: 'Logo', width: 1, height: 1 } as never)?.url).toBe(
    '/pictures/logo-1a2b3c4d.png',
  )
  expect(pictureOf('an-id-not-loaded')).toBeNull()
})

describe('with no database at all', () => {
  let dirs: { media: string; copy: string }
  beforeAll(async () => {
    dirs = { media: await mkdtemp(path.join(tmpdir(), 'pictures-media-')), copy: await mkdtemp(path.join(tmpdir(), 'pictures-copy-')) }
    await writeFile(path.join(dirs.media, 'shown-1a2b3c4d.png'), await png('red'))
    await writeFile(path.join(dirs.media, 'secret-1a2b3c4d.png'), await png('blue'))
    await writeFile(path.join(dirs.copy, 'pictures.json'), JSON.stringify(['shown-1a2b3c4d.png']))
    await mkdir(path.join(dirs.media, 'sub'))
  })
  afterAll(async () => {
    await rm(dirs.media, { recursive: true, force: true })
    await rm(dirs.copy, { recursive: true, force: true })
  })
  const stub = () => {
    vi.stubEnv('MEDIA_DIR', dirs.media)
    vi.stubEnv('CONTENT_COPY_DIR', dirs.copy)
  }

  it('REQ-069: a published picture loads with the database stopped', async () => {
    stub()
    const res = await ask('shown-1a2b3c4d.png')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('image/png')
    expect(Buffer.from(await res.arrayBuffer())).toEqual(await png('red'))
  })

  it('REQ-071: pictures are kept a year', async () => {
    stub()
    expect((await ask('shown-1a2b3c4d.png')).headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
  })

  it('REQ-069: a picture that published content does not use gets 404, though its file exists', async () => {
    stub()
    const res = await ask('secret-1a2b3c4d.png')
    expect(res.status).toBe(404)
    expect(res.headers.get('cache-control')).not.toContain('immutable')
  })

  it('REQ-069: an address outside the picture folder gets 404', async () => {
    stub()
    for (const file of ['../payload.config.ts', '..%2Fpayload.config.ts', 'sub', '', '.', 'shown-1a2b3c4d.png/..']) {
      expect((await ask(file)).status).toBe(404)
    }
  })

  it('REQ-069: with no saved copy yet, every picture gets 404', async () => {
    vi.stubEnv('MEDIA_DIR', dirs.media)
    vi.stubEnv('CONTENT_COPY_DIR', path.join(dirs.copy, 'missing'))
    expect((await ask('shown-1a2b3c4d.png')).status).toBe(404)
  })
})

describe('with Payload', () => {
  let cms: Cms
  beforeAll(async () => {
    cms = await startCms()
  })
  afterAll(() => cms?.stop())

  const filenameOf = async (id: string | number) => (await cms.payload.findByID({ collection: 'media', id })).filename as string

  it('REQ-069: a picture used only in a draft gets 404, and one used in published content loads', async () => {
    vi.stubEnv('MEDIA_DIR', cms.mediaDir)
    vi.stubEnv('CONTENT_COPY_DIR', cms.copyDir)
    const draftOnly = await addPicture(cms, 'Draft only')
    const published = await addPicture(cms, 'Published')
    const t = { quote: 'Good', rating: '5' }
    await cms.payload.create({ collection: 'testimonials', data: { ...t, name: 'D', picture: draftOnly, _status: 'draft' } as never, draft: true })
    await cms.payload.create({ collection: 'testimonials', data: { ...t, name: 'P', picture: published, _status: 'published' } as never })
    await refreshed()
    expect((await ask(await filenameOf(draftOnly))).status).toBe(404)
    expect((await ask(await filenameOf(published))).status).toBe(200)
  })

  it('REQ-071: replacing a picture gives it a new address', async () => {
    const id = await addPicture(cms, 'Replaced')
    const before = await filenameOf(id)
    const data = await png('orange')
    await cms.payload.update({ collection: 'media', id, data: {}, file: { data, mimetype: 'image/png', name: 'teal.png', size: data.length } })
    const after = await filenameOf(id)
    expect(after).not.toBe(before)
    expect(after).toMatch(/^teal-[0-9a-f]{8}\.png$/)
  })
})
