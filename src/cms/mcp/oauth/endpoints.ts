// OAuth 2.1 sign-in for the Claude connector (ADR-0031 P15, REQ-086; ported from ainorax-web). Mounted as Payload
// endpoints under /api/oauth/*, so the CMS session cookie says who is signing in on /authorize.
import type { Endpoint, PayloadRequest } from 'payload'

import {
  ACCESS_TTL_S,
  CODE_TTL_S,
  REFRESH_TTL_S,
  SCOPE,
  consentToken,
  escapeHtml,
  hashSecret,
  isAllowedRedirectUri,
  parseAuthorizeParams,
  randomToken,
  verifyPkce,
  type AuthorizeParams,
} from './core'
import { logLine } from '../log'
import { recordProblem } from '../problems'
import { MAX_CLIENTS, sweep, underLimit } from './limits'
import { mcpResourceUrl } from './urls'

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', Pragma: 'no-cache' } })

const tooMany = () => oauthError('slow_down', 429, 'Too many requests, try again later')

const oauthError = (error: string, status = 400, description?: string) =>
  json({ error, ...(description ? { error_description: description } : {}) }, status)

const page = (title: string, body: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title>
<style>body{font-family:system-ui,sans-serif;background:#141414;color:#f3f4f6;display:grid;place-items:center;min-height:100vh;margin:0}
main{max-width:28rem;padding:2rem;border:1px solid #2a2a2a;border-radius:1rem;background:#1c1c1c}h1{font-size:1.25rem;margin:0 0 1rem}p,li{line-height:1.5;color:#d1d5db}
.row{display:flex;gap:.75rem;margin-top:1.5rem}button{flex:1;padding:.75rem;border-radius:999px;border:1px solid #4b5563;font-size:1rem;cursor:pointer;background:transparent;color:#f3f4f6}
button[value=allow]{background:#E02126;border-color:#E02126;color:#fff}</style></head><body><main>${body}</main></body></html>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        // Other sites can't frame it: the site-wide headers say so (src/web/security-headers.ts).
        'Referrer-Policy': 'no-referrer',
      },
    },
  )

/** Where the approval goes, in words the person can check: Claude's site, or an app on their own computer. */
const destination = (redirectUri: string) => {
  const url = new URL(redirectUri)
  return url.protocol === 'https:' ? url.host : 'an app on this computer (Claude Code)'
}

const errorPage = (message: string, status = 400) => page('Cannot connect', `<h1>Cannot connect Claude</h1><p>${escapeHtml(message)}</p>`, status)

async function readForm(req: PayloadRequest): Promise<URLSearchParams> {
  const raw = req.text ? await req.text() : ''
  const type = req.headers.get('content-type') ?? ''
  if (type.includes('application/json')) {
    try {
      return new URLSearchParams(Object.entries(JSON.parse(raw) as Record<string, string>).map(([k, v]) => [k, String(v)]))
    } catch {
      return new URLSearchParams()
    }
  }
  return new URLSearchParams(raw)
}

const secret = (req: PayloadRequest) => req.payload.secret
const isStaff = (user: PayloadRequest['user']) => user?.role === 'admin' || user?.role === 'editor'

async function findClient(req: PayloadRequest, clientId: string) {
  const { docs } = await req.payload.find({ collection: 'oauth-clients', where: { clientId: { equals: clientId } }, limit: 1, depth: 0, overrideAccess: true })
  return docs[0]
}

function callback(redirectUri: string, params: Record<string, string>) {
  const url = new URL(redirectUri)
  for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v)
  return new Response(null, { status: 303, headers: { Location: url.toString(), 'Cache-Control': 'no-store' } })
}

async function validatedRequest(req: PayloadRequest, q: URLSearchParams): Promise<AuthorizeParams | Response> {
  const p = parseAuthorizeParams(q, mcpResourceUrl())
  if ('error' in p) return errorPage(`The connection request is not valid (${p.error}). Remove the connector in Claude and add it again.`)
  const client = await findClient(req, p.clientId)
  const uris = (client?.redirectUris ?? []) as unknown
  if (!client || !Array.isArray(uris) || !uris.includes(p.redirectUri)) return errorPage('This Claude connection is not registered here. Remove the connector in Claude and add it again.')
  return p
}

/** RFC 7591: Claude registers itself when the connector is added. Public clients only. */
const register: Endpoint = {
  path: '/oauth/register',
  method: 'post',
  handler: async (req) => {
    if (!underLimit(req, 'register', 10, 60 * 60 * 1000)) return tooMany()
    await sweep(req)
    const { totalDocs } = await req.payload.count({ collection: 'oauth-clients', overrideAccess: true })
    if (totalDocs >= MAX_CLIENTS) {
      req.payload.logger.warn(logLine('client registration refused: limit reached', { clients: totalDocs }))
      await recordProblem(req, 'New Claude connections refused', `The limit of ${MAX_CLIENTS} registered clients was reached.`, null)
      return oauthError('temporarily_unavailable', 503, 'Registration is closed for now')
    }
    let body: Record<string, unknown> = {}
    try {
      body = JSON.parse(req.text ? await req.text() : '{}') as Record<string, unknown>
    } catch {
      return oauthError('invalid_client_metadata', 400, 'Body must be JSON')
    }
    const redirectUris = body.redirect_uris
    if (!Array.isArray(redirectUris) || redirectUris.length === 0 || redirectUris.length > 5 || !redirectUris.every(isAllowedRedirectUri)) {
      return oauthError('invalid_redirect_uri', 400, 'Only Claude callback URLs and loopback addresses are allowed')
    }
    const method = body.token_endpoint_auth_method ?? 'none'
    if (method !== 'none') return oauthError('invalid_client_metadata', 400, 'Only public clients (token_endpoint_auth_method=none) are supported')
    const clientId = `mcp_${randomToken(16)}`
    const clientName = String(body.client_name ?? 'Claude').slice(0, 100)
    await req.payload.create({ collection: 'oauth-clients', data: { clientId, clientName, redirectUris }, overrideAccess: true })
    return json(
      {
        client_id: clientId,
        client_id_issued_at: Math.floor(Date.now() / 1000),
        client_name: clientName,
        redirect_uris: redirectUris,
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
        scope: SCOPE,
      },
      201,
    )
  },
}

/** Step 1: asks a signed-in admin or editor "Allow Claude?", or sends them to the CMS login first. */
const authorizeGet: Endpoint = {
  path: '/oauth/authorize',
  method: 'get',
  handler: async (req) => {
    const q = new URL(req.url ?? '', 'http://x').searchParams
    const p = await validatedRequest(req, q)
    if (p instanceof Response) return p
    if (!req.user) {
      const back = `/api/oauth/authorize?${q.toString()}`
      return new Response(null, { status: 303, headers: { Location: `/admin/login?redirect=${encodeURIComponent(back)}`, 'Cache-Control': 'no-store' } })
    }
    if (!isStaff(req.user)) return errorPage('Only CMS accounts can connect Claude to the website.', 403)
    if ((req.user as { claudeAccess?: boolean | null }).claudeAccess === false)
      return errorPage('Claude access is off for your account. Ask an admin to switch it on.', 403)
    const user = req.user as { id: string | number; name?: string; email?: string }
    const who = escapeHtml(user.name || user.email || 'you')
    const hidden = Object.entries({
      client_id: p.clientId,
      redirect_uri: p.redirectUri,
      code_challenge: p.codeChallenge,
      code_challenge_method: 'S256',
      response_type: 'code',
      state: p.state,
      scope: p.scope,
      resource: p.resource,
      consent: consentToken(secret(req), String(user.id), p),
    })
      .map(([k, v]) => `<input type="hidden" name="${k}" value="${escapeHtml(v)}">`)
      .join('')
    return page(
      'Connect Claude',
      `<h1>Allow Claude to edit emiratehub.ae as ${who}?</h1>
<p>Claude will be able to change and publish the website content your account can change. It can't delete anything for good, and you can disconnect at any time.</p>
<p>After you allow it, you go back to <strong>${escapeHtml(destination(p.redirectUri))}</strong>. If you didn't just add the connector in Claude, click Cancel.</p>
<form method="post" action="/api/oauth/authorize">${hidden}<div class="row"><button name="action" value="deny">Cancel</button><button name="action" value="allow">Allow</button></div></form>`,
    )
  },
}

/** Step 2: the consent form posts here; on Allow, issue a one-time code bound to the PKCE challenge. */
const authorizePost: Endpoint = {
  path: '/oauth/authorize',
  method: 'post',
  handler: async (req) => {
    if (!underLimit(req, 'authorize', 30, 60 * 1000)) return errorPage('Too many attempts. Wait a minute and start again from Claude.', 429)
    const form = await readForm(req)
    const p = await validatedRequest(req, form)
    if (p instanceof Response) return p
    if (!req.user || !isStaff(req.user)) return errorPage('Your session has ended. Start the connection again from Claude.', 401)
    const expected = consentToken(secret(req), String(req.user.id), p)
    if (form.get('consent') !== expected) return errorPage('This approval form has expired. Start the connection again from Claude.', 400)
    if (form.get('action') !== 'allow') return callback(p.redirectUri, { error: 'access_denied', state: p.state })
    const code = randomToken()
    await req.payload.create({
      collection: 'oauth-codes',
      data: {
        codeHash: hashSecret(secret(req), code),
        clientId: p.clientId,
        user: String(req.user.id),
        redirectUri: p.redirectUri,
        codeChallenge: p.codeChallenge,
        expiresAt: new Date(Date.now() + CODE_TTL_S * 1000).toISOString(),
      },
      overrideAccess: true,
    })
    req.payload.logger.info(logLine('connector authorized', { user: req.user.id, client: p.clientId }))
    return callback(p.redirectUri, { code, state: p.state, iss: new URL(mcpResourceUrl()).origin })
  },
}

/**
 * Issues a token pair. A new sign-in creates a connection row; a refresh rotates the hashes on the same row,
 * so Admin → Claude connections shows one row per connected Claude app.
 */
async function issueTokens(req: PayloadRequest, userId: string, clientId: string, existing?: { id: string | number; refreshHash: string }) {
  const client = await findClient(req, clientId)
  if (!client) return oauthError('invalid_client', 401)
  const now = Date.now()
  await req.payload.update({ collection: 'oauth-clients', id: client.id, data: { lastUsedAt: new Date(now).toISOString() }, overrideAccess: true })
  const accessToken = randomToken()
  const refreshToken = randomToken()
  const data = {
    accessHash: hashSecret(secret(req), accessToken),
    refreshHash: hashSecret(secret(req), refreshToken),
    lastUsedAt: new Date(now).toISOString(),
    accessExpiresAt: new Date(now + ACCESS_TTL_S * 1000).toISOString(),
    refreshExpiresAt: new Date(now + REFRESH_TTL_S * 1000).toISOString(),
  }
  if (existing) {
    // Conditional and field-narrow (see revokeConnection): rotate only if the row still holds the presented refresh
    // token and isn't revoked. A parallel refresh with the same token that lost the race finds nothing to rotate,
    // which is the same as a reuse: both parties held one token.
    const rotated = await req.payload.db.updateOne({
      collection: 'oauth-tokens',
      where: { and: [{ id: { equals: existing.id } }, { refreshHash: { equals: existing.refreshHash } }, { revoked: { not_equals: true } }] },
      data: { ...data, previousRefreshHash: existing.refreshHash },
      req,
    })
    if (!rotated) {
      await revokeConnection(req, existing.id, userId, 'refresh token used twice at once')
      return oauthError('invalid_grant')
    }
  } else {
    await req.payload.create({ collection: 'oauth-tokens', data: { ...data, clientId, clientName: client.clientName || 'Claude', user: userId }, overrideAccess: true })
  }
  return json({ access_token: accessToken, token_type: 'Bearer', expires_in: ACCESS_TTL_S, refresh_token: refreshToken, scope: SCOPE })
}

/**
 * Revokes one connection by writing only `revoked`. payload.update would rewrite the whole row as read, so a
 * concurrent rotation's new hashes (or a concurrent revoke) could be lost.
 */
async function revokeConnection(req: PayloadRequest, id: string | number, user: string, reason: string) {
  await req.payload.db.updateOne({ collection: 'oauth-tokens', where: { id: { equals: id } }, data: { revoked: true }, returning: false, req })
  req.payload.logger.warn(logLine(`${reason}: connection revoked`, { user, connection: id }))
  // A reused refresh token can mean someone else has the connection's key (P17).
  if (reason.includes('refresh token')) {
    const person = await req.payload.findByID({ collection: 'users', id: user, depth: 0, overrideAccess: true, disableErrors: true })
    await recordProblem(req, 'Claude connection revoked', `${reason}. Connection ${id} was disconnected; the person connects again from Claude.`, person ?? { id: user })
  }
}

const relId = (v: unknown) => String(v && typeof v === 'object' && 'id' in v ? (v as { id: string | number }).id : v)

/** Exchanges a code (with the PKCE verifier) or a refresh token. Refresh tokens rotate: the old pair stops working. */
const token: Endpoint = {
  path: '/oauth/token',
  method: 'post',
  handler: async (req) => {
    if (!underLimit(req, 'token', 60, 60 * 1000)) return tooMany()
    await sweep(req)
    const form = await readForm(req)
    const grant = form.get('grant_type')
    const clientId = form.get('client_id') ?? ''

    if (grant === 'authorization_code') {
      const code = form.get('code') ?? ''
      const { docs } = await req.payload.find({ collection: 'oauth-codes', where: { codeHash: { equals: hashSecret(secret(req), code) } }, limit: 1, depth: 0, overrideAccess: true })
      const row = docs[0]
      if (!row) return oauthError('invalid_grant')
      // One use only, whatever happens next.
      await req.payload.delete({ collection: 'oauth-codes', id: row.id, overrideAccess: true })
      if (new Date(row.expiresAt).getTime() < Date.now()) return oauthError('invalid_grant', 400, 'Code expired')
      if (row.clientId !== clientId || row.redirectUri !== form.get('redirect_uri')) return oauthError('invalid_grant')
      if (!verifyPkce(form.get('code_verifier'), row.codeChallenge)) return oauthError('invalid_grant', 400, 'PKCE check failed')
      return issueTokens(req, relId(row.user), clientId)
    }

    if (grant === 'refresh_token') {
      const refresh = form.get('refresh_token') ?? ''
      const { docs } = await req.payload.find({ collection: 'oauth-tokens', where: { refreshHash: { equals: hashSecret(secret(req), refresh) } }, limit: 1, depth: 0, overrideAccess: true })
      const row = docs[0]
      if (!row) {
        // Reuse detection (OAuth 2.1): a refresh token that was already exchanged means two parties hold it.
        // Revoke the connection, so neither the thief nor the stolen copy keeps working.
        const reused = await req.payload.find({ collection: 'oauth-tokens', where: { previousRefreshHash: { equals: hashSecret(secret(req), refresh) } }, limit: 1, depth: 0, overrideAccess: true })
        const victim = reused.docs[0]
        if (victim && !victim.revoked) await revokeConnection(req, victim.id, relId(victim.user), 'refresh token reused')
        return oauthError('invalid_grant')
      }
      if (row.revoked || row.clientId !== clientId || new Date(row.refreshExpiresAt).getTime() < Date.now()) return oauthError('invalid_grant')
      const user = await req.payload.findByID({ collection: 'users', id: relId(row.user), depth: 0, overrideAccess: true, disableErrors: true })
      if (!user || !isStaff(user as PayloadRequest['user'])) {
        await revokeConnection(req, row.id, relId(row.user), 'account no longer has access')
        return oauthError('invalid_grant', 400, 'Account no longer has access')
      }
      // Rotation: the old refresh and access tokens stop matching the moment the hashes are replaced.
      // Hidden fields aren't returned by reads, so the replaced hash is computed from the token just presented.
      return issueTokens(req, String(user.id), clientId, { id: row.id, refreshHash: hashSecret(secret(req), refresh) })
    }

    return oauthError('unsupported_grant_type')
  },
}

export const oauthEndpoints: Endpoint[] = [register, authorizeGet, authorizePost, token]
