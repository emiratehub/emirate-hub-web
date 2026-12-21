import { expect, it } from 'vitest'

import nextConfig from '../../../next.config'
import { SECURITY_HEADERS } from '../../../src/web/security-headers'

it("Payload's extra headers are sent only for its own admin pages", async () => {
  const rules = (await nextConfig.headers?.()) ?? []
  const payloadRules = rules.filter((rule) => rule.headers !== SECURITY_HEADERS)
  expect(payloadRules.length).toBeGreaterThan(0)
  expect(payloadRules.map((rule) => rule.source)).toEqual(payloadRules.map(() => '/admin/:path*'))
})

it('REQ-056 (#218, Q95): the security headers go on every address, and nothing says what runs the site', async () => {
  const rules = (await nextConfig.headers?.()) ?? []
  expect(rules.filter((rule) => rule.headers === SECURITY_HEADERS).map((rule) => rule.source)).toEqual(['/:path*'])
  expect(nextConfig.poweredByHeader).toBe(false)
  expect(rules.flatMap((rule) => rule.headers).some((header) => header.key.toLowerCase() === 'x-powered-by')).toBe(false)
})
