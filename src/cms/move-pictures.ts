import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'

import { ListObjectsV2Command, PutObjectCommand } from '@aws-sdk/client-s3'

import { type PictureStorage, s3For } from './picture-storage'

const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
}

const inBucket = async (storage: PictureStorage) => {
  const keys = new Set<string>()
  let ContinuationToken: string | undefined
  do {
    const page = await s3For(storage).send(new ListObjectsV2Command({ Bucket: storage.bucket, ContinuationToken }))
    for (const { Key } of page.Contents ?? []) if (Key) keys.add(Key)
    ContinuationToken = page.IsTruncated ? page.NextContinuationToken : undefined
  } while (ContinuationToken)
  return keys
}

/**
 * REQ-069 (#225, Q98): copies every picture file in `mediaDir`, sizes included, to the bucket, skipping
 * ones already there, so it can run again after a failure. Uploads nothing unless `write` is true.
 */
export const movePictures = async ({ mediaDir, storage, write }: { mediaDir: string; storage: PictureStorage; write: boolean }) => {
  const there = await inBucket(storage)
  const names = (await readdir(mediaDir)).filter((name) => TYPES[path.extname(name).toLowerCase()]).sort()
  const uploaded: string[] = []
  let alreadyThere = 0
  for (const name of names) {
    const file = path.join(mediaDir, name)
    if (!(await stat(file)).isFile()) continue
    if (there.has(name)) {
      alreadyThere += 1
      continue
    }
    if (write) {
      const Body = await readFile(file)
      await s3For(storage).send(new PutObjectCommand({ Bucket: storage.bucket, Key: name, Body, ContentType: TYPES[path.extname(name).toLowerCase()] }))
    }
    uploaded.push(name)
  }
  return { uploaded, alreadyThere }
}
