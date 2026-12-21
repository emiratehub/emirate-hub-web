import { readdir } from 'node:fs/promises'

import { S3Client } from '@aws-sdk/client-s3'
import { mockClient } from 'aws-sdk-client-mock'
import { afterAll, beforeAll, expect, it } from 'vitest'

import { addPicture, type Cms, startCms } from './helpers'

const s3 = mockClient(S3Client)
let cms: Cms
beforeAll(async () => {
  cms = await startCms()
})
afterAll(() => cms?.stop())

it('REQ-069 (Q98): without S3_BUCKET, pictures stay on the disk, as today', async () => {
  const id = await addPicture(cms, 'On the disk')
  const { filename } = await cms.payload.findByID({ collection: 'media', id })
  expect(await readdir(cms.mediaDir)).toContain(filename)
  expect(s3.calls()).toHaveLength(0)
})
