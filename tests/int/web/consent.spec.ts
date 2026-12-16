import { expect, it } from 'vitest'

import { CONSENT_MAX_AGE, TRACKING_COOKIES, readConsent, trackingFor, trackingIds } from '../../../src/web/consent'

const settings = {
  tagManager: { on: true, code: 'gtm-ab12cd' },
  analytics: { on: true, code: 'G-XY12Z' },
  pixel: { on: true, code: '1234567890' },
} as never
const page = (consent: 'yes' | 'no' | null) => JSON.stringify(trackingFor(consent, trackingIds(settings)))

it('REQ-053: the answer is read from its cookie, and anything else counts as no answer yet', () => {
  expect(readConsent('yes')).toBe('yes')
  expect(readConsent('no')).toBe('no')
  for (const other of [undefined, '', 'maybe', 'YES ']) expect(readConsent(other)).toBeNull()
})

it('REQ-053: the answer is remembered for 6 months (W4)', () => {
  expect(CONSENT_MAX_AGE).toBe(60 * 60 * 24 * 183)
})

it('REQ-053: with no answer and with "Reject", the page loads nothing from Google or Meta', () => {
  for (const consent of [null, 'no'] as const) {
    expect(page(consent)).not.toMatch(/google|facebook|gtm|fbq|G-XY12Z|1234567890/i)
  }
})

it('REQ-053: with "Accept", the page loads the tracking IDs set in Payload', () => {
  const accepted = trackingFor('yes', trackingIds(settings))
  expect(accepted.tagManager).toBe('GTM-AB12CD')
  expect(accepted.analytics).toBe('G-XY12Z')
  expect(accepted.pixel).toBe('1234567890')
})

it('REQ-053: a tool switched off in Search and tracking stays off, even after "Accept"', () => {
  const ids = trackingIds({ tagManager: { on: false, code: 'GTM-AB12CD' }, analytics: { on: true, code: '' }, pixel: { on: true, code: '42' } } as never)
  expect(trackingFor('yes', ids)).toEqual({ tagManager: null, analytics: null, pixel: null })
})

it('REQ-053: an ID that is not in its usual form is ignored, so it can never add code to the page', () => {
  const ids = trackingIds({
    tagManager: { on: true, code: "GTM-1');alert(1);//" },
    analytics: { on: true, code: 'G-1"><script>' },
    pixel: { on: true, code: '123;fbq()' },
  } as never)
  expect(ids).toEqual({ tagManager: null, analytics: null, pixel: null })
  expect(trackingIds(null)).toEqual({ tagManager: null, analytics: null, pixel: null })
})

it('REQ-053: "Reject" clears the usual Google and Meta cookies', () => {
  expect(TRACKING_COOKIES).toEqual(expect.arrayContaining(['_ga', '_gid', '_gat', '_gcl_au', '_fbp', '_fbc']))
})
