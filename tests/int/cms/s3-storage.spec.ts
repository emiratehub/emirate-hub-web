import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { DeleteObjectCommand, GetObjectCommand, HeadBucketCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { mockClient } from 'aws-sdk-client-mock'
import sharp from 'sharp'
import { Readable } from 'node:stream'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { GET } from '../../../app/(site)/pictures/[file]/route'
import { movePictures } from '../../../src/cms/move-pictures'
import { pictureStorageFrom, picturesUp } from '../../../src/cms/picture-storage'
import { type Cms, startCms } from './helpers'

vi.mock('next/cache', () => ({ revalidateTag: () => {}, revalidatePath: () => {} }))

const s3 = mockClient(S3Client)
const BUCKET = { bucket: 'emirate-hub-pictures', region: 'me-central-1' }
const png = (colour: string) => sharp({ create: { width: 9, height: 9, channels: 3, background: colour } }).png().toBuffer()
/** What S3 sends back: a stream that can also be read whole, as the AWS SDK's is. */
const body = (data: Buffer) => Object.assign(Readable.from([data]), { transformToByteArray: async () => new Uint8Array(data) }) as never
const ask = (file: string) => GET(new Request(`http://localhost:3000/pictures/${file}`), { params: Promise.resolve({ file }) })
/** Saves a picture wide enough to get its smaller sizes, and returns its ID. */
const addPicture = async (cms: Cms, alt: string) => {
  const data = await sharp({ create: { width: 800, height: 400, channels: 3, background: 'teal' } }).png().toBuffer()
  return (await cms.payload.create({ collection: 'media', data: { alt }, file: { data, mimetype: 'image/png', name: 'teal.png', size: data.length } })).id
}
const putKeys = () => s3.commandCalls(PutObjectCommand).map((call) => call.args[0].input.Key)

afterEach(() => {
  s3.reset()
  vi.unstubAllEnvs()
})

it('REQ-069 (Q98): S3_BUCKET picks S3; it needs S3_REGION, and no keys are read', () => {
  expect(pictureStorageFrom({})).toBeNull()
  expect(pictureStorageFrom({ S3_BUCKET: ' ' })).toBeNull()
  expect(pictureStorageFrom({ S3_BUCKET: 'emirate-hub-pictures', S3_REGION: 'me-central-1' })).toEqual(BUCKET)
  expect(() => pictureStorageFrom({ S3_BUCKET: 'emirate-hub-pictures' })).toThrow(/S3_REGION/)
})

describe('with S3_BUCKET set', () => {
  let cms: Cms
  beforeAll(async () => {
    cms = await startCms(undefined, { pictures: BUCKET })
  })
  afterAll(() => cms?.stop())

  it('REQ-069 (Q98): an upload and its sizes are written to S3, by file name, not to the disk', async () => {
    s3.on(PutObjectCommand).resolves({})
    const id = await addPicture(cms, 'In the bucket')
    const doc = await cms.payload.findByID({ collection: 'media', id })
    const names = [doc.filename, ...Object.values(doc.sizes ?? {}).map((size) => size?.filename)].filter(Boolean)
    expect(names.length).toBeGreaterThan(1)
    expect(putKeys().sort()).toEqual([...names].sort())
    expect(s3.commandCalls(PutObjectCommand).every((call) => call.args[0].input.Bucket === BUCKET.bucket && !call.args[0].input.ACL)).toBe(true)
    expect(await readdir(cms.mediaDir)).toEqual([])
  })

  it('REQ-069 (Q98): the admin still shows the picture, read from S3 through Payload', async () => {
    s3.on(PutObjectCommand).resolves({})
    const id = await addPicture(cms, 'Shown in the admin')
    const filename = (await cms.payload.findByID({ collection: 'media', id })).filename as string
    const data = await png('teal')
    s3.on(HeadObjectCommand, { Bucket: BUCKET.bucket, Key: filename }).resolves({ ContentLength: data.length, ContentType: 'image/png' })
    s3.on(GetObjectCommand, { Bucket: BUCKET.bucket, Key: filename }).resolves({ Body: body(data), ContentType: 'image/png', ContentLength: data.length })
    const res = await cms.request(`/api/media/file/${filename}`)
    expect(res.status).toBe(200)
    expect(Buffer.from(await res.arrayBuffer())).toEqual(data)
  })

  it('REQ-069 (Q98): deleting a picture for good deletes it from S3', async () => {
    s3.on(PutObjectCommand).resolves({})
    s3.on(DeleteObjectCommand).resolves({})
    const id = await addPicture(cms, 'Deleted')
    const { filename } = await cms.payload.findByID({ collection: 'media', id })
    await cms.payload.delete({ collection: 'media', id })
    expect(s3.commandCalls(DeleteObjectCommand).map((call) => call.args[0].input.Key)).toContain(filename)
  })
})

describe('/pictures with no database at all', () => {
  let copy: string
  beforeAll(async () => {
    copy = await mkdtemp(path.join(tmpdir(), 's3-copy-'))
    await writeFile(path.join(copy, 'pictures.json'), JSON.stringify(['shown-1a2b3c4d.png']))
  })
  afterAll(() => rm(copy, { recursive: true, force: true }))
  const stub = () => {
    vi.stubEnv('S3_BUCKET', BUCKET.bucket)
    vi.stubEnv('S3_REGION', BUCKET.region)
    vi.stubEnv('CONTENT_COPY_DIR', copy)
    vi.stubEnv('MEDIA_DIR', path.join(copy, 'no-pictures-here'))
  }

  it('REQ-069 (Q98): /pictures/<file> reads from S3 with the database down, kept a year', async () => {
    stub()
    const data = await png('red')
    s3.on(GetObjectCommand, { Bucket: BUCKET.bucket, Key: 'shown-1a2b3c4d.png' }).resolves({ Body: body(data) })
    const res = await ask('shown-1a2b3c4d.png')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('image/png')
    expect(res.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
    expect(Buffer.from(await res.arrayBuffer())).toEqual(data)
  })

  it('REQ-069 (Q98): an unpublished picture is never asked of S3', async () => {
    stub()
    expect((await ask('secret-1a2b3c4d.png')).status).toBe(404)
    expect(s3.commandCalls(GetObjectCommand)).toHaveLength(0)
  })

  it('REQ-069 (Q98): a file missing from S3 is 404; S3 not answering is 503, never kept', async () => {
    stub()
    s3.on(GetObjectCommand).rejectsOnce(Object.assign(new Error('gone'), { name: 'NoSuchKey' })).rejects(new Error('connect ETIMEDOUT'))
    const missing = await ask('shown-1a2b3c4d.png')
    expect(missing.status).toBe(404)
    const down = await ask('shown-1a2b3c4d.png')
    expect(down.status).toBe(503)
    expect(down.headers.get('cache-control')).toBe('no-store')
  })
})

it('REQ-069 (Q98, #223): picture storage counts as up when S3 answers, down when it does not, and "disk" without S3', async () => {
  expect(await picturesUp(null)).toBe('disk')
  s3.on(HeadBucketCommand).resolvesOnce({}).rejects(new Error('AccessDenied'))
  expect(await picturesUp(BUCKET)).toBe('up')
  expect(await picturesUp(BUCKET)).toBe('down')
})

describe('move-pictures-to-s3', () => {
  let media: string
  beforeAll(async () => {
    media = await mkdtemp(path.join(tmpdir(), 'move-media-'))
    for (const name of ['a-11111111.png', 'a-11111111-300x300.png', 'b-22222222.webp', 'notes.txt']) await writeFile(path.join(media, name), name)
  })
  afterAll(() => rm(media, { recursive: true, force: true }))

  it('REQ-069 (Q98): uploads only the pictures S3 does not have yet, with their type', async () => {
    s3.on(ListObjectsV2Command).resolvesOnce({ Contents: [{ Key: 'a-11111111.png' }], IsTruncated: true, NextContinuationToken: 'next' })
      .resolves({ Contents: [{ Key: 'a-11111111-300x300.png' }] })
    s3.on(PutObjectCommand).resolves({})
    const result = await movePictures({ mediaDir: media, storage: BUCKET, write: true })
    expect(result).toEqual({ uploaded: ['b-22222222.webp'], alreadyThere: 2 })
    expect(s3.commandCalls(PutObjectCommand).map((call) => [call.args[0].input.Key, call.args[0].input.ContentType])).toEqual([['b-22222222.webp', 'image/webp']])
    expect(s3.commandCalls(ListObjectsV2Command)[1].args[0].input).toMatchObject({ Bucket: BUCKET.bucket, ContinuationToken: 'next' })
  })

  it('REQ-069 (Q98): without --yes it only says what it would upload', async () => {
    s3.on(ListObjectsV2Command).resolves({ Contents: [] })
    const result = await movePictures({ mediaDir: media, storage: BUCKET, write: false })
    expect(result).toEqual({ uploaded: ['a-11111111-300x300.png', 'a-11111111.png', 'b-22222222.webp'], alreadyThere: 0 })
    expect(s3.commandCalls(PutObjectCommand)).toHaveLength(0)
  })
})
