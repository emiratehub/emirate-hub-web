import { afterAll, beforeAll, expect, it } from 'vitest'

import { type Cms, startCms } from './helpers'

let cms: Cms
beforeAll(async () => {
  delete process.env.MCP_ENABLED
  cms = await startCms()
})
afterAll(() => cms?.stop())

it('REQ-092: without MCP_ENABLED=1 the connector and its sign-in do not exist, and API keys never do', async () => {
  for (const [method, path] of [['POST', '/api/mcp'], ['POST', '/api/oauth/register'], ['GET', '/api/oauth/authorize'], ['POST', '/api/oauth/token']]) {
    const res = await cms.request(path, { method, headers: { 'content-type': 'application/json' }, body: method === 'POST' ? '{}' : undefined })
    expect(res.status, `${method} ${path}`).toBe(404)
  }
  expect(cms.payload.config.collections.map((c) => c.slug)).not.toContain('payload-mcp-api-keys')
})
