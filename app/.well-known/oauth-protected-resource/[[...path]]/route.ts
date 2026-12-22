import { mcpEnabled, protectedResourceMetadata } from '../../../../src/cms/mcp/oauth/urls'

export const dynamic = 'force-dynamic'

/** RFC 9728, at the root and at `/api/mcp`, which clients try first (ADR-0031). Not found while the connector is off. */
export async function GET(_request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path } = await params
  if (!mcpEnabled() || (path && path.join('/') !== 'api/mcp')) return new Response('Not found', { status: 404 })
  return Response.json(protectedResourceMetadata(), { headers: { 'Cache-Control': 'public, max-age=3600' } })
}
