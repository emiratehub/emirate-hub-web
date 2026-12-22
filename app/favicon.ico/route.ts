import { getSettings } from '../../src/web/content'
import { brandIcons } from '../../src/web/seo'

/**
 * #274 (REQ-077): the bare /favicon.ico address, which some browsers and crawlers ask for directly. It sends them
 * on to the icon set in Brand, so it follows any change made there.
 */
export async function GET() {
  const icons = brandIcons(await getSettings()) as { icon?: { url: string }[] } | undefined
  const url = icons?.icon?.[0]?.url
  if (!url) return new Response('Not found', { status: 404 })
  // A relative address, so it stays on whatever address the visitor used (behind nginx the app only sees http).
  return new Response(null, { status: 307, headers: { Location: url, 'Cache-Control': 'public, max-age=3600' } })
}
