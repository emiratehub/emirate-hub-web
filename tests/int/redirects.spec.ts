import { expect, it } from 'vitest'

import nextConfig from '../../next.config'

it('REQ-031: the two old footer addresses lead to the right service pages', async () => {
  const redirects = await nextConfig.redirects?.()
  expect(redirects).toEqual(expect.arrayContaining([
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
  ]))
})

it('REQ-051: the "forgot password" page leads back to sign-in until there is an email service', async () => {
  // Payload's own page says "Email Sent" even when no email can be sent.
  expect(await nextConfig.redirects?.()).toContainEqual({
    source: '/admin/forgot',
    destination: '/admin/login',
    permanent: false,
  })
})
