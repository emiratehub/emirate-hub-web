import { type NextRequest, NextResponse } from 'next/server'

/** Next's draft-mode cookie. Payload's sign-in cookie is `payload-token`. */
const PREVIEW = '__prerender_bypass'

/**
 * REQ-007, REQ-015: someone who previewed and then signed out (or whose session ran out) still has the
 * preview cookie. While it's there, Next skips the kept copy, so each page reads the database and fails if
 * it's down. Payload removes its own cookie on sign-out, so a preview cookie without it is dropped here.
 */
export function proxy(request: NextRequest) {
  // The matcher checks this too. Checked again so a signed-in editor's preview never depends on it.
  if (request.cookies.has('payload-token')) return NextResponse.next()
  const headers = new Headers(request.headers)
  const kept = request.cookies.getAll().filter(({ name }) => name !== PREVIEW)
  headers.set('cookie', kept.map(({ name, value }) => `${name}=${value}`).join('; '))
  const response = NextResponse.next({ request: { headers } })
  response.cookies.delete(PREVIEW)
  return response
}

export const config = {
  matcher: [
    {
      source: '/((?!api|admin|_next|favicon.ico).*)',
      // Written out, because Next reads the matcher when it builds and ignores variables.
      has: [{ type: 'cookie', key: '__prerender_bypass' }],
      missing: [{ type: 'cookie', key: 'payload-token' }],
    },
  ],
}
