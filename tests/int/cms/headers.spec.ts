import { expect, it } from 'vitest'

import nextConfig from '../../../next.config'

it("Payload's extra headers are sent only for its own admin pages", async () => {
  const rules = (await nextConfig.headers?.()) ?? []
  expect(rules.length).toBeGreaterThan(0)
  expect(rules.map((rule) => rule.source)).toEqual(rules.map(() => '/admin/:path*'))
})
