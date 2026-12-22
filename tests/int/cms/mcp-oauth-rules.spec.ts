import { createHash } from 'node:crypto'

import { expect, it } from 'vitest'

import { consentToken, isAllowedRedirectUri, parseAuthorizeParams, verifyPkce } from '../../../src/cms/mcp/oauth/core'
import { clientAddress } from '../../../src/cms/mcp/oauth/limits'

const RESOURCE = 'https://emiratehub.ae/api/mcp'
const verifier = 'a'.repeat(43)
const challenge = createHash('sha256').update(verifier).digest('base64url')
const query = (over: Record<string, string> = {}) =>
  new URLSearchParams({
    response_type: 'code',
    client_id: 'mcp_x',
    redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state: 's',
    ...over,
  })

it("REQ-086: sign-in sends people back only to Claude's own address or to this computer (Claude Code)", () => {
  for (const ok of ['https://claude.ai/api/mcp/auth_callback', 'https://claude.com/api/mcp/auth_callback', 'http://127.0.0.1:33418/callback', 'http://localhost:5555/cb'])
    expect(isAllowedRedirectUri(ok), ok).toBe(true)
  for (const bad of ['https://evil.example/cb', 'http://claude.ai/api/mcp/auth_callback', 'https://claude.ai/other', 'http://user:pw@localhost/cb', 'http://localhost/cb#x', 'http://10.0.0.1/cb', 42, ''])
    expect(isAllowedRedirectUri(bad), String(bad)).toBe(false)
})

it('REQ-086: only the PKCE S256 code flow is accepted, for this connector and its one scope', () => {
  expect(parseAuthorizeParams(query(), RESOURCE)).toMatchObject({ clientId: 'mcp_x', scope: 'content' })
  expect(parseAuthorizeParams(query({ response_type: 'token' }), RESOURCE)).toEqual({ error: 'unsupported_response_type' })
  expect(parseAuthorizeParams(query({ code_challenge_method: 'plain' }), RESOURCE)).toEqual({ error: 'invalid_pkce' })
  expect(parseAuthorizeParams(query({ redirect_uri: 'https://evil.example/cb' }), RESOURCE)).toEqual({ error: 'invalid_redirect_uri' })
  expect(parseAuthorizeParams(query({ resource: 'https://other.example/api/mcp' }), RESOURCE)).toEqual({ error: 'invalid_target' })
  expect(parseAuthorizeParams(query({ scope: 'content admin' }), RESOURCE)).toEqual({ error: 'invalid_scope' })
})

it('REQ-086: the PKCE check needs the exact verifier', () => {
  expect(verifyPkce(verifier, challenge)).toBe(true)
  expect(verifyPkce('b'.repeat(43), challenge)).toBe(false)
  expect(verifyPkce('short', challenge)).toBe(false)
})

it('REQ-086: an approval is tied to the person and the exact request', () => {
  const p = parseAuthorizeParams(query(), RESOURCE)
  if ('error' in p) throw new Error(p.error)
  expect(consentToken('secret', '1', p)).toBe(consentToken('secret', '1', p))
  expect(consentToken('secret', '2', p)).not.toBe(consentToken('secret', '1', p))
  expect(consentToken('secret', '1', { ...p, state: 'other' })).not.toBe(consentToken('secret', '1', p))
})

it("REQ-092: limits count the address nginx adds, not ones the visitor makes up", () => {
  const req = (value?: string) => ({ headers: new Headers(value ? { 'x-forwarded-for': value } : {}) })
  expect(clientAddress(req('1.2.3.4, 5.6.7.8'))).toBe('5.6.7.8')
  expect(clientAddress(req('9.9.9.9'))).toBe('9.9.9.9')
  expect(clientAddress(req())).toBe('local')
})
