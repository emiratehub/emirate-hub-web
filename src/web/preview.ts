import type { TypedUser } from 'payload'

import type { Reader } from './read'

const NO_STORE = { 'cache-control': 'no-store' }

/** REQ-007: a page on this website, or null. Stops preview being used to send someone to another site. */
export const safePath = (value: string | null | undefined): string | null => {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\s]/.test(value)) return null
  let decoded: string
  try {
    decoded = decodeURIComponent(value)
  } catch {
    return null
  }
  if (decoded.startsWith('//') || decoded.includes('\\')) return null
  return new URL(value, 'http://site.invalid').origin === 'http://site.invalid' ? value : null
}

/** Drafts only in draft mode and only for someone signed in to Payload. The draft cookie alone is not enough. */
export const previewReader = ({ isEnabled, user }: { isEnabled: boolean; user: TypedUser | null }): Reader =>
  isEnabled && user ? { draft: true, user } : {}

/**
 * A relative address: the browser goes to it on the site it is on. Behind nginx, `request.url` names the app's own
 * address (localhost and its port), which a visitor's browser can't open.
 */
const goTo = (path: string) => new Response(null, { status: 307, headers: { ...NO_STORE, location: path } })

/** `/preview?path=…`: signed in, turns on draft mode; either way opens the page. */
export const startPreview = async (request: Request, { enable, signedIn }: { enable: () => void; signedIn: () => Promise<boolean> }) => {
  const path = safePath(new URL(request.url).searchParams.get('path'))
  if (!path) return new Response('Preview needs a page on this website.', { status: 400, headers: NO_STORE })
  if (await signedIn()) enable()
  return goTo(path)
}

/** `/preview/exit?path=…`: turns draft mode off and goes back to the page, or home. */
export const exitPreview = async (request: Request, { disable }: { disable: () => void }) => {
  disable()
  return goTo(safePath(new URL(request.url).searchParams.get('path')) ?? '/')
}
