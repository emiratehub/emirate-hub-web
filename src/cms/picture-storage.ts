import { GetObjectCommand, HeadBucketCommand, S3Client } from '@aws-sdk/client-s3'

/**
 * REQ-069 (#225, ADR-0030 Q98): where picture files live. With `S3_BUCKET` set they are in that private
 * bucket, named as on the disk (the bucket holds nothing else, and pictures saved before the move have no folder); without it, on the disk (`MEDIA_DIR`), as in development and tests. No keys are
 * read: on the server the EC2 role gives access.
 */
export type PictureStorage = { bucket: string; region: string }

export const pictureStorageFrom = (env: Record<string, string | undefined> = process.env): PictureStorage | null => {
  const bucket = env.S3_BUCKET?.trim()
  if (!bucket) return null
  const region = env.S3_REGION?.trim()
  if (!region) throw new Error('S3_BUCKET is set, so S3_REGION must be too. See .env.example.')
  return { bucket, region }
}

/** One S3 connection per region for the whole server, kept on globalThis so reloads share it. */
const clients: Map<string, S3Client> = ((globalThis as { [key: symbol]: Map<string, S3Client> | undefined })[Symbol.for('emirate-hub.s3')] ??= new Map())
export const s3For = ({ region }: PictureStorage) => {
  let client = clients.get(region)
  if (!client) clients.set(region, (client = new S3Client({ region })))
  return client
}

export class PictureStorageDown extends Error {}

/** One picture file from S3, or null when the bucket has no such file. Throws `PictureStorageDown` otherwise. */
export const readFromS3 = async (storage: PictureStorage, file: string): Promise<Uint8Array | null> => {
  try {
    const { Body } = await s3For(storage).send(new GetObjectCommand({ Bucket: storage.bucket, Key: file }))
    if (!Body) return null
    return await Body.transformToByteArray()
  } catch (error) {
    if ((error as { name?: string }).name === 'NoSuchKey') return null
    throw new PictureStorageDown('Picture storage did not answer.', { cause: error })
  }
}

/** #223: for /api/health. */
export const picturesUp = async (storage: PictureStorage | null): Promise<'up' | 'down' | 'disk'> => {
  if (!storage) return 'disk'
  try {
    await s3For(storage).send(new HeadBucketCommand({ Bucket: storage.bucket }))
    return 'up'
  } catch {
    return 'down'
  }
}
