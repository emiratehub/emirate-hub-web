import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { type Config, type Endpoint, type PayloadRequest, UnauthorizedError } from 'payload'

import { logLine } from './log'
import { oauthClients, oauthCodes, oauthTokens } from './oauth/collections'
import { mcpProblems, recordProblem } from './problems'
import { hashSecret } from './oauth/core'
import { oauthEndpoints } from './oauth/endpoints'
import { mcpEnabled, protectedResourceMetadataUrl } from './oauth/urls'
import { mcpTools, toolSwitchesFor } from './tools/index'

/** The plugin's API-key list. Taken out: sign-in is OAuth only (ADR-0031 P15), and it would be a second way in. */
const API_KEY_LIST = 'payload-mcp-api-keys'

/** The person behind a bearer token: a live, unrevoked connection of an account that still has a role. */
const userForToken = async (req: PayloadRequest) => {
  const header = req.headers.get('authorization') ?? ''
  if (!header.startsWith('Bearer ')) throw new UnauthorizedError()
  const { docs } = await req.payload.find({
    collection: 'oauth-tokens',
    where: { accessHash: { equals: hashSecret(req.payload.secret, header.slice(7).trim()) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const row = docs[0]
  if (!row || row.revoked || new Date(row.accessExpiresAt).getTime() < Date.now()) throw new UnauthorizedError()
  const userId = typeof row.user === 'object' ? row.user.id : row.user
  const user = await req.payload.findByID({ collection: 'users', id: userId, depth: 0, overrideAccess: true, disableErrors: true })
  if (!user?.role) throw new UnauthorizedError()
  // "Last used" in Claude connections, at most every 5 minutes. Only that field, and only while the row is live:
  // a full update would rewrite the row as read above and could undo a Revoked tick saved in between.
  if (!row.lastUsedAt || Date.now() - new Date(row.lastUsedAt).getTime() > 5 * 60 * 1000) {
    await req.payload.db.updateOne({
      collection: 'oauth-tokens',
      where: { and: [{ id: { equals: row.id } }, { revoked: { not_equals: true } }] },
      data: { lastUsedAt: new Date().toISOString() },
      returning: false,
      req,
    })
  }
  return { ...user, collection: 'users' as const, _strategy: 'mcp-oauth' }
}

/** 401 with WWW-Authenticate, so Claude finds the sign-in (MCP authorization, RFC 9728). */
/**
 * #272: why /api/mcp turned a request down. Only the error message the server sent back, never the request
 * itself, so no content reaches the log.
 */
export const rejectedReason = (body: string) => body.match(/"message"\s*:\s*"((?:[^"\\]|\\.)*)"/)?.[1]?.slice(0, 200)

/** #277: claude.ai first asks for a protocol version newer than the SDK knows, then falls back. Not a problem. */
const VERSION_HANDSHAKE = /^Bad Request: Unsupported protocol version/

const logRejected = (req: PayloadRequest, status: number, body: string) => {
  const reason = rejectedReason(body)
  if (!(status === 400 && reason && VERSION_HANDSHAKE.test(reason))) void recordProblem(req, `Request refused (${status})`, reason)
  return req.payload.logger.warn(
    logLine('request refused', {
      status,
      method: req.method,
      user: req.user?.id,
      version: req.headers.get('mcp-protocol-version'),
      session: req.headers.get('mcp-session-id') ? 'yes' : undefined,
      reason,
    }),
  )
}

/**
 * mcp-handler reads a JSON body in a callback nothing waits for, so broken JSON left the request hanging and threw an
 * unhandled error, which can stop the server. It's checked here, after the token (so only a working connection gets
 * its body read), and answered as JSON-RPC does. It goes to the server log only, not the dashboard (REQ-097).
 */
class BrokenJson extends Error {}

const checkJson = async (req: PayloadRequest) => {
  if (req.method !== 'POST' || !req.headers.get('content-type')?.includes('application/json')) return
  const raw = req.body ? await new Response(req.body).text() : ''
  try {
    JSON.parse(raw)
  } catch {
    throw new BrokenJson()
  }
  Object.defineProperty(req, 'body', { value: new Response(raw).body, configurable: true })
}

const withChallenge = (endpoint: Endpoint): Endpoint => ({
  ...endpoint,
  handler: async (req) => {
    try {
      const res = await endpoint.handler(req)
      // A POST carries one request, and its reply ends the stream. Reading the whole reply here lets the tool finish
      // before this returns, so Next applies the cache clearing the tool asked for.
      if (req.method === 'POST' && res.body) {
        const body = await res.arrayBuffer()
        if (res.status >= 400) logRejected(req, res.status, new TextDecoder().decode(body))
        return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers })
      }
      if (res.status >= 400) logRejected(req, res.status, '')
      return res
    } catch (error) {
      if (error instanceof BrokenJson) {
        req.payload.logger.warn(logLine('request refused', { status: 400, method: req.method, user: req.user?.id, reason: 'body is not JSON' }))
        return Response.json({ jsonrpc: '2.0', error: { code: -32700, message: 'Parse error: the body is not JSON.' }, id: null }, { status: 400 })
      }
      if (error instanceof UnauthorizedError || (error as { status?: number })?.status === 401) {
        return Response.json(
          { error: 'invalid_token' },
          { status: 401, headers: { 'WWW-Authenticate': `Bearer resource_metadata="${protectedResourceMetadataUrl()}", scope="content"` } },
        )
      }
      await recordProblem(req, 'Connector error', error instanceof Error ? error.message : String(error))
      throw error
    }
  },
})

/** REQ-086 (ADR-0031): the Claude connector at /api/mcp, with its own sign-in. Off unless MCP_ENABLED=1. */
export const withClaudeConnector = (incoming: Config): Config => {
  const enabled = mcpEnabled()
  const base = mcpPlugin({
    disabled: !enabled,
    mcp: {
      tools: mcpTools,
      serverOptions: {
        serverInfo: { name: 'Emirate Hub website', version: '1.0.0' },
        instructions: 'Tools for changing emiratehub.ae content as the signed-in person.',
      },
      handlerOptions: { maxDuration: 60 },
    },
    // Only our own tools, and only those the person's role allows. Read on every request, so a change applies at once.
    overrideAuth: async (req) => {
      const user = await userForToken(req)
      await checkJson(req)
      return { user, 'payload-mcp-tool': toolSwitchesFor(user) } as never
    },
  })
  const built = base({ ...incoming, collections: [...(incoming.collections ?? []), oauthClients, oauthCodes, oauthTokens, mcpProblems] }) as Config
  const config = { ...built, collections: (built.collections ?? []).filter((c) => c.slug !== API_KEY_LIST) }
  if (!enabled) return config
  return {
    ...config,
    endpoints: [...(config.endpoints ?? []).map((e) => (e.path === '/mcp' ? withChallenge(e) : e)), ...oauthEndpoints],
  }
}
