import { afterEach, describe, expect, it, vi } from 'vitest'

import { crmHeaders, visitorAddress } from '../../../lib/api/crmHeaders'

const request = (forwardedFor?: string) =>
  new Request('http://localhost/api/leads', { method: 'POST', headers: forwardedFor ? { 'x-forwarded-for': forwardedFor } : {} })

// #293 (Plan v2): the CRM owns its lists; the website tells it which enquiries are ours, and who sent them.
describe('REQ-043 (#293): what the website tells the CRM', () => {
  afterEach(() => vi.unstubAllEnvs())

  it("uses the address nginx added, not the ones the visitor's side sent", () => {
    expect(visitorAddress(request('1.2.3.4, 203.0.113.9'))).toBe('203.0.113.9')
    expect(visitorAddress(request('203.0.113.9'))).toBe('203.0.113.9')
    expect(visitorAddress(request())).toBeUndefined()
  })

  it('sends the key and the visitor address when the key is set', () => {
    vi.stubEnv('CRM_LEAD_KEY', 'k'.repeat(64))
    expect(crmHeaders(request('203.0.113.9'))).toEqual({ 'x-website-key': 'k'.repeat(64), 'x-visitor-ip': '203.0.113.9' })
  })

  it('sends nothing extra without the key', () => {
    vi.stubEnv('CRM_LEAD_KEY', '')
    expect(crmHeaders(request('203.0.113.9'))).toEqual({})
  })
})
