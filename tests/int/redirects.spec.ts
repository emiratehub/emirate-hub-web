import { expect, it } from 'vitest'

import nextConfig from '../../next.config'

it('REQ-031: the two old footer addresses lead to the right service pages', async () => {
  const redirects = await nextConfig.redirects?.()
  expect(redirects).toEqual([
    {
      source: '/services/corporate-bank-account-opening',
      destination: '/services/banking',
      permanent: true,
    },
    {
      source: '/services/corporate-tax-vat-compliance',
      destination: '/services/tax-readiness',
      permanent: true,
    },
  ])
})
