import { siteUrl } from '../../../web/seo'

/** ADR-0031 P22: the connector is off unless MCP_ENABLED=1. Read at request time, on the server only. */
export const mcpEnabled = () => process.env.MCP_ENABLED === '1'

/** The protected resource (RFC 9728): the MCP address itself. */
export const mcpResourceUrl = () => `${siteUrl()}/api/mcp`

export const protectedResourceMetadataUrl = () => `${siteUrl()}/.well-known/oauth-protected-resource/api/mcp`

/** RFC 8414: where Claude finds the sign-in. */
export const authorizationServerMetadata = () => {
  const site = siteUrl()
  return {
    issuer: site,
    authorization_endpoint: `${site}/api/oauth/authorize`,
    token_endpoint: `${site}/api/oauth/token`,
    registration_endpoint: `${site}/api/oauth/register`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: ['content'],
    authorization_response_iss_parameter_supported: true,
  }
}

export const protectedResourceMetadata = () => ({
  resource: mcpResourceUrl(),
  authorization_servers: [siteUrl()],
  scopes_supported: ['content'],
  bearer_methods_supported: ['header'],
  resource_name: 'Emirate Hub website',
})
