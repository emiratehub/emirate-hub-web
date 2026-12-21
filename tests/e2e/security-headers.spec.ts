import { expect, test } from '@playwright/test'

import { SECURITY_HEADERS } from '../../src/web/security-headers'

// REQ-056 (#218, ADR-0029 Q95): every page, the admin and the API send the security headers, and no X-Powered-By.
for (const path of ['/', '/about', '/services/-', '/admin/login', '/api/users/me']) {
  test(`REQ-056: ${path} sends the security headers and doesn't say what runs the site`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 })
    const headers = response.headers()
    for (const { key, value } of SECURITY_HEADERS) expect(headers[key.toLowerCase()], key).toBe(value)
    expect(headers['x-powered-by']).toBeUndefined()
  })
}
