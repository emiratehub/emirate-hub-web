// OAuth 2.1 helpers for the Claude connector (ADR-0031 P15, ported from ainorax-web). Pure functions only, tested without Payload.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export const SCOPE = 'content'
export const CODE_TTL_S = 60
export const ACCESS_TTL_S = 60 * 60
export const REFRESH_TTL_S = 30 * 24 * 60 * 60

/** Claude's hosted callback (claude.ai, Claude Desktop, mobile) plus loopback for Claude Code (RFC 8252). */
const HOSTED_CALLBACKS = new Set(['https://claude.ai/api/mcp/auth_callback', 'https://claude.com/api/mcp/auth_callback'])

export function isAllowedRedirectUri(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 512) return false
  if (HOSTED_CALLBACKS.has(value)) return true
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  const loopback = url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.hostname === '[::1]'
  return url.protocol === 'http:' && loopback && !url.username && !url.password && !url.hash
}

export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url')

/** Tokens and codes are stored only as keyed hashes, never in plain text. */
export const hashSecret = (secret: string, value: string) => createHmac('sha256', secret).update(value).digest('hex')

/** PKCE S256 (RFC 7636): base64url(sha256(verifier)) must equal the challenge. */
export function verifyPkce(verifier: unknown, challenge: string): boolean {
  if (typeof verifier !== 'string' || !/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier)) return false
  const computed = Buffer.from(createHash('sha256').update(verifier).digest('base64url'))
  const expected = Buffer.from(challenge)
  return computed.length === expected.length && timingSafeEqual(computed, expected)
}

export const isValidChallenge = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9\-_]{43}$/.test(value)

export type AuthorizeParams = {
  clientId: string
  redirectUri: string
  codeChallenge: string
  state: string
  scope: string
  resource: string
}

/**
 * Validates an authorization request's own parameters (the client lookup happens in the endpoint).
 * Returns the parameters or the error to show. Only `code` with PKCE S256 is accepted.
 */
export function parseAuthorizeParams(q: URLSearchParams, resourceUrl: string): AuthorizeParams | { error: string } {
  const get = (k: string) => q.get(k) ?? ''
  if (get('response_type') !== 'code') return { error: 'unsupported_response_type' }
  if (!get('client_id') || get('client_id').length > 128) return { error: 'invalid_client' }
  if (!isAllowedRedirectUri(get('redirect_uri'))) return { error: 'invalid_redirect_uri' }
  if (get('code_challenge_method') !== 'S256' || !isValidChallenge(get('code_challenge'))) return { error: 'invalid_pkce' }
  if (get('state').length > 512) return { error: 'invalid_state' }
  const resource = get('resource')
  if (resource && resource.replace(/\/$/, '') !== resourceUrl) return { error: 'invalid_target' }
  const scope = get('scope')
  if (scope && !scope.split(' ').every((s) => s === SCOPE)) return { error: 'invalid_scope' }
  return {
    clientId: get('client_id'),
    redirectUri: get('redirect_uri'),
    codeChallenge: get('code_challenge'),
    state: get('state'),
    scope: SCOPE,
    resource: resourceUrl,
  }
}

/** Binds the consent form to the signed-in user and the exact request, so it can't be replayed for another one. */
export const consentToken = (secret: string, userId: string, p: AuthorizeParams) =>
  hashSecret(secret, ['consent', userId, p.clientId, p.redirectUri, p.codeChallenge, p.state].join('\n'))

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
