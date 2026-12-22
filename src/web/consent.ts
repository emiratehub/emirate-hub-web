import type { SearchTracking } from '../../payload-types'

/** REQ-053, ADR-0026 W3: one answer for all tracking, kept in this cookie. */
export const CONSENT_COOKIE = 'eh-consent'
/** W4: about 6 months, then the banner asks again. */
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 183
/** Cookies Google and Meta usually set. "Reject" removes the ones this site can reach. */
export const TRACKING_COOKIES = ['_ga', '_gid', '_gat', '_gcl_au', '_fbp', '_fbc']

export type Consent = 'yes' | 'no'
export type TrackingIds = { tagManager: string | null; analytics: string | null; pixel: string | null }

/**
 * #252: runs before the first paint. When the visitor has already answered, it marks the page so CSS hides the
 * banner made in advance, and it never flashes up.
 */
export const consentScript = `if(/(?:^|; )${CONSENT_COOKIE}=(?:yes|no)(?:;|$)/.test(document.cookie))document.documentElement.dataset.consent="answered"`

export const readConsent = (value: string | undefined | null): Consent | null => (value === 'yes' || value === 'no' ? value : null)

// Each ID ends up inside a script, so only its usual form is accepted.
const idOf = (tool: { on?: boolean | null; code?: string | null } | undefined, form: RegExp, tidy = (code: string) => code) => {
  if (!tool?.on || !tool.code) return null
  const code = tidy(tool.code.trim())
  return form.test(code) ? code : null
}

/** The IDs switched on in Search and tracking, or null for each one that is off or not in its usual form. */
export const trackingIds = (settings: SearchTracking | null): TrackingIds => ({
  tagManager: idOf(settings?.tagManager, /^GTM-[A-Z0-9]{4,12}$/, (code) => {
    const upper = code.toUpperCase()
    return upper.startsWith('GTM-') ? upper : `GTM-${upper}`
  }),
  analytics: idOf(settings?.analytics, /^G-[A-Z0-9]{4,12}$/, (code) => code.toUpperCase()),
  pixel: idOf(settings?.pixel, /^\d{5,20}$/),
})

/** What the page loads: nothing until the visitor says "Accept". */
export const trackingFor = (consent: Consent | null, ids: TrackingIds): TrackingIds =>
  consent === 'yes' ? ids : { tagManager: null, analytics: null, pixel: null }
