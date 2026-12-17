import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

const part = (text: string) => JSON.parse(Buffer.from(text, 'base64url').toString('utf8')) as Record<string, unknown>

/**
 * #157: whether a `payload-token` cookie is a real, unexpired sign-in. Payload signs it with HS256, using a key
 * it derives from PAYLOAD_SECRET (`payload/dist/index.js`). Checked here without Payload, so the proxy stays light.
 */
export const isSignedIn = (token: string | undefined, secret = process.env.PAYLOAD_SECRET) => {
  if (!token || !secret) return false
  const [head, body, signature, ...extra] = token.split('.')
  if (!head || !body || !signature || extra.length > 0) return false
  try {
    if (part(head).alg !== 'HS256') return false
    const key = createHash('sha256').update(secret).digest('hex').slice(0, 32)
    const expected = createHmac('sha256', key).update(`${head}.${body}`).digest()
    const given = Buffer.from(signature, 'base64url')
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false
    const { exp } = part(body)
    return typeof exp === 'number' && exp * 1000 > Date.now()
  } catch {
    return false
  }
}
