import { type NextRequest, NextResponse } from 'next/server'

import { isUnknownItem } from './src/web/known'
import { redirectFor } from './src/web/redirects'
import { isSignedIn } from './src/web/signed-in'

/** Next's draft-mode cookie. Payload's sign-in cookie is `payload-token`. */
const PREVIEW = '__prerender_bypass'

/** One address that is always the normal 404, so every made-up address shares one kept page. */
export const NOT_FOUND_ADDRESS = '/services/-'

/**
 * REQ-007, REQ-015: someone who previewed and then signed out (or whose session ran out) still has the
 * preview cookie. While it's there, Next skips the kept copy, so each page reads the database and fails if
 * it's down. Payload removes its own cookie on sign-out, so a preview cookie without it is dropped here.
 */
const dropOldPreview = (request: NextRequest) => {
  if (!request.cookies.has(PREVIEW) || request.cookies.has('payload-token')) return NextResponse.next()
  const headers = new Headers(request.headers)
  const kept = request.cookies.getAll().filter(({ name }) => name !== PREVIEW)
  headers.set('cookie', kept.map(({ name, value }) => `${name}=${value}`).join('; '))
  const response = NextResponse.next({ request: { headers } })
  response.cookies.delete(PREVIEW)
  return response
}

export async function proxy(request: NextRequest) {
  // REQ-080 (ADR-0029 Q32): the redirects list, from the saved copy, so it works with the database down.
  const redirect = await redirectFor(request.nextUrl.pathname)
  if (redirect) {
    const to = redirect.to.startsWith('/') ? new URL(redirect.to, request.nextUrl.origin) : new URL(redirect.to)
    // #163: the query string, such as utm_ tags, goes along. The redirect's own query wins.
    for (const [key, value] of request.nextUrl.searchParams) if (!to.searchParams.has(key)) to.searchParams.append(key, value)
    return NextResponse.redirect(to, redirect.permanent ? 308 : 307)
  }
  // C2: a made-up service or post address never reaches its page, so it can't add a kept page of its own.
  // A preview may show an unpublished item, so a real signed-in preview always reaches the page (#157).
  const preview = request.cookies.has(PREVIEW) && isSignedIn(request.cookies.get('payload-token')?.value)
  if (!preview && (await isUnknownItem(request.nextUrl.pathname))) {
    return NextResponse.rewrite(new URL(NOT_FOUND_ADDRESS, request.nextUrl.origin))
  }
  return dropOldPreview(request)
}

export const config = {
  // Every website address. The admin, the API, Next's own files and pictures never redirect. #163: whole
  // path parts only, so /administration or /pictures-guide still redirect.
  // `.well-known/`: the Claude connector's sign-in addresses (ADR-0031).
  matcher: ['/((?!api/|api$|admin/|admin$|_next/|pictures/|flags/|\\.well-known/|favicon\\.ico$).*)'],
}
