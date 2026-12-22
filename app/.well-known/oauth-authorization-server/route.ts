import { authorizationServerMetadata, mcpEnabled } from '../../../src/cms/mcp/oauth/urls'

export const dynamic = 'force-dynamic'

/** RFC 8414: where Claude finds the connector's sign-in (ADR-0031). Not found while the connector is off. */
export function GET() {
  if (!mcpEnabled()) return new Response('Not found', { status: 404 })
  return Response.json(authorizationServerMetadata(), { headers: { 'Cache-Control': 'public, max-age=3600' } })
}
