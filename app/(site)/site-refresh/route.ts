import { timingSafeEqual } from 'node:crypto'

import { revalidateTag } from 'next/cache'

import { CONTENT_TAG } from '../../../src/cms/refresh'

const same = (a: string, b: string) => {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/**
 * REQ-068, P4: clears the website's cache when content changed outside it, for example by `npm run import`.
 * Only someone who knows `REFRESH_SECRET` may ask. Without that setting, nobody may.
 */
export async function POST(request: Request) {
  const secret = process.env.REFRESH_SECRET
  const given = request.headers.get('x-refresh-secret') ?? ''
  if (!secret || !same(given, secret)) return new Response(null, { status: 404 })
  revalidateTag(CONTENT_TAG, { expire: 0 })
  return new Response(null, { status: 204 })
}
