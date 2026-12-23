import { createHash } from 'node:crypto'

import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { resetLimits } from '../../../src/cms/mcp/oauth/limits'
import { addPicture, type Cms, startCms } from './helpers'

// REQ-086, REQ-091, REQ-092 (ADR-0031): the connector's whole sign-in, as Claude goes through it, against a real CMS.
const SITE = 'http://localhost:3000'
const CALLBACK = 'https://claude.ai/api/mcp/auth_callback'
const PASSWORD = 'three camels at sunset'
const verifier = 'v'.repeat(50)
const challenge = createHash('sha256').update(verifier).digest('base64url')

let cms: Cms
beforeAll(async () => {
  process.env.MCP_ENABLED = '1'
  process.env.SITE_URL = SITE
  cms = await startCms()
  for (const [name, role] of [['Boss', 'admin'], ['Ed', 'editor']] as const)
    await cms.payload.create({ collection: 'users', data: { email: `${name.toLowerCase()}@example.com`, password: PASSWORD, name, role } })
})
afterAll(async () => {
  await cms?.stop()
  delete process.env.MCP_ENABLED
  delete process.env.SITE_URL
})
beforeEach(() => resetLimits())

const post = (path: string, body: string, headers: Record<string, string> = {}) =>
  cms.request(`/api${path}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers }, body })
const json = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  cms.request(`/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })
const signIn = async (who: string) => (await (await json('/users/login', { email: `${who}@example.com`, password: PASSWORD })).json()).token as string

const register = async () => (await (await json('/oauth/register', { client_name: 'Claude', redirect_uris: [CALLBACK] })).json()).client_id as string

const authorizeQuery = (clientId: string) =>
  new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: CALLBACK, code_challenge: challenge, code_challenge_method: 'S256', state: 'st' })

/** Goes through the consent page as `who`, and returns the one-time code. */
const approve = async (clientId: string, who: string) => {
  const jwt = await signIn(who)
  const q = authorizeQuery(clientId)
  const page = await (await cms.request(`/api/oauth/authorize?${q}`, { headers: { authorization: `JWT ${jwt}` } })).text()
  const consent = page.match(/name="consent" value="([^"]+)"/)?.[1]
  expect(consent, 'consent page').toBeTruthy()
  q.set('consent', consent!)
  q.set('action', 'allow')
  const res = await post('/oauth/authorize', q.toString(), { authorization: `JWT ${jwt}` })
  expect(res.status).toBe(303)
  const back = new URL(res.headers.get('location')!)
  expect(back.origin + back.pathname).toBe(CALLBACK)
  expect(back.searchParams.get('state')).toBe('st')
  return back.searchParams.get('code')!
}

const exchange = async (fields: Record<string, string>) => {
  const res = await post('/oauth/token', new URLSearchParams(fields).toString())
  return { status: res.status, body: await res.json() }
}
const connect = async (who: string) => {
  const clientId = await register()
  const code = await approve(clientId, who)
  const { body } = await exchange({ grant_type: 'authorization_code', code, client_id: clientId, redirect_uri: CALLBACK, code_verifier: verifier })
  return { clientId, ...body } as { clientId: string; access_token: string; refresh_token: string }
}

/** One MCP call, the way Claude sends it. The answer comes back as a server-sent event or plain JSON. */
const mcp = async (token: string | null, method: string, params: object = {}) => {
  const res = await json('/mcp', { jsonrpc: '2.0', id: 1, method, params }, {
    accept: 'application/json, text/event-stream',
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  })
  const raw = await res.text()
  const data = raw.includes('data: ') ? raw.split('\n').find((l) => l.startsWith('data: '))!.slice(6) : raw
  return { status: res.status, headers: res.headers, body: data ? JSON.parse(data) : null }
}

it('REQ-086: Claude registers, the person approves with their CMS login, and Claude gets tokens for the one scope', async () => {
  const clientId = await register()
  expect(clientId).toMatch(/^mcp_/)
  // Not signed in yet: off to the CMS login, which comes back here.
  const res = await cms.request(`/api/oauth/authorize?${authorizeQuery(clientId)}`)
  expect(res.status).toBe(303)
  expect(res.headers.get('location')).toMatch(/^\/admin\/login\?redirect=%2Fapi%2Foauth%2Fauthorize/)

  const code = await approve(clientId, 'ed')
  const wrong = await exchange({ grant_type: 'authorization_code', code, client_id: clientId, redirect_uri: CALLBACK, code_verifier: 'w'.repeat(50) })
  expect(wrong.status).toBe(400)
  // A code works once, even after a failed try.
  const again = await exchange({ grant_type: 'authorization_code', code, client_id: clientId, redirect_uri: CALLBACK, code_verifier: verifier })
  expect(again.body.error).toBe('invalid_grant')

  const tokens = await connect('ed')
  expect(tokens).toMatchObject({ scope: 'content' })
  expect(tokens.access_token).toBeTruthy()
})

it('REQ-086: registration refuses addresses that are not Claude or this computer', async () => {
  const res = await json('/oauth/register', { redirect_uris: ['https://evil.example/cb'] })
  expect(res.status).toBe(400)
})

it('REQ-086, REQ-087: with a token, Claude sees the tools for the person and calls them as that person', async () => {
  const { access_token } = await connect('ed')
  const list = await mcp(access_token, 'tools/list')
  expect(list.body.result.tools.map((t: { name: string }) => t.name)).toContain('myClaudeAccess')
  const call = await mcp(access_token, 'tools/call', { name: 'myClaudeAccess', arguments: {} })
  expect(JSON.parse(call.body.result.content[0].text)).toMatchObject({ signedInAs: 'Ed', role: 'editor' })
})

it('REQ-086: without a valid token, the connector answers 401 and says where to sign in', async () => {
  for (const token of [null, 'made-up']) {
    const res = await mcp(token, 'tools/list')
    expect(res.status).toBe(401)
    expect(res.headers.get('www-authenticate')).toContain(`resource_metadata="${SITE}/.well-known/oauth-protected-resource/api/mcp"`)
  }
})

it('REQ-091: refresh tokens rotate, and a used one presented again cuts the connection off', async () => {
  const first = await connect('boss')
  const next = await exchange({ grant_type: 'refresh_token', refresh_token: first.refresh_token, client_id: first.clientId })
  expect(next.status).toBe(200)
  expect((await mcp(first.access_token, 'tools/list')).status).toBe(401)
  expect((await mcp(next.body.access_token, 'tools/list')).status).toBe(200)

  const replay = await exchange({ grant_type: 'refresh_token', refresh_token: first.refresh_token, client_id: first.clientId })
  expect(replay.body.error).toBe('invalid_grant')
  expect((await mcp(next.body.access_token, 'tools/list')).status).toBe(401)
})

it('REQ-091: a revoked connection stops at once and cannot be brought back', async () => {
  const { access_token, clientId } = await connect('boss')
  const { docs } = await cms.payload.find({ collection: 'oauth-tokens', where: { clientId: { equals: clientId } }, overrideAccess: true })
  const row = docs[0]
  await cms.payload.update({ collection: 'oauth-tokens', id: row.id, data: { revoked: true }, overrideAccess: true })
  expect((await mcp(access_token, 'tools/list')).status).toBe(401)
  const back = await cms.payload.update({ collection: 'oauth-tokens', id: row.id, data: { revoked: false }, overrideAccess: true })
  expect(back.revoked).toBe(true)
})

it('REQ-091: removing the account role ends its connections on the next refresh', async () => {
  const tokens = await connect('ed')
  const { docs } = await cms.payload.find({ collection: 'users', where: { email: { equals: 'ed@example.com' } }, overrideAccess: true })
  await cms.payload.db.updateOne({ collection: 'users', where: { id: { equals: docs[0].id } }, data: { role: null } })
  expect((await mcp(tokens.access_token, 'tools/list')).status).toBe(401)
  const refresh = await exchange({ grant_type: 'refresh_token', refresh_token: tokens.refresh_token, client_id: tokens.clientId })
  expect(refresh.body.error).toBe('invalid_grant')
  await cms.payload.db.updateOne({ collection: 'users', where: { id: { equals: docs[0].id } }, data: { role: 'editor' } })
})

it('REQ-092: the sign-in limits too many registrations from one address', async () => {
  const codes = []
  for (let i = 0; i < 11; i++) codes.push((await json('/oauth/register', { redirect_uris: [CALLBACK] }, { 'x-forwarded-for': '7.7.7.7' })).status)
  expect(codes.slice(0, 10).every((c) => c === 201)).toBe(true)
  expect(codes[10]).toBe(429)
})

it('REQ-091: the sign-in lists are closed to the API, and the hashes never show', async () => {
  await connect('ed')
  const boss = await signIn('boss')
  for (const list of ['oauth-clients', 'oauth-codes'])
    expect((await cms.request(`/api/${list}`, { headers: { authorization: `JWT ${boss}` } })).status, list).toBe(403)
  const rows = await (await cms.request('/api/oauth-tokens', { headers: { authorization: `JWT ${boss}` } })).json()
  expect(rows.docs.length).toBeGreaterThan(0)
  for (const row of rows.docs) expect(row.accessHash ?? row.refreshHash ?? row.previousRefreshHash).toBeUndefined()
})

const userId = async (who: string) =>
  (await cms.payload.find({ collection: 'users', where: { email: { equals: `${who}@example.com` } }, overrideAccess: true })).docs[0].id
const setClaudeAccess = (id: string | number, on: boolean) => cms.payload.update({ collection: 'users', id, data: { claudeAccess: on }, overrideAccess: true })

it('REQ-087: with Claude access off, the person keeps only the tool that explains why, and cannot connect again', async () => {
  const { access_token } = await connect('ed')
  const ed = await userId('ed')
  await setClaudeAccess(ed, false)
  try {
    expect((await mcp(access_token, 'tools/list')).body.result.tools.map((t: { name: string }) => t.name)).toEqual(['myClaudeAccess'])
    const why = await mcp(access_token, 'tools/call', { name: 'myClaudeAccess', arguments: {} })
    expect(JSON.parse(why.body.result.content[0].text)).toMatchObject({ claudeAccess: 'off' })
    const jwt = await signIn('ed')
    const page = await (await cms.request(`/api/oauth/authorize?${authorizeQuery(await register())}`, { headers: { authorization: `JWT ${jwt}` } })).text()
    expect(page).toContain('Claude access is off')
  } finally {
    await setClaudeAccess(ed, true)
  }
  expect((await mcp(access_token, 'tools/list')).status).toBe(200)
})

it('REQ-087: only an admin can switch Claude access, and it starts on', async () => {
  const ed = await userId('ed')
  expect((await cms.payload.findByID({ collection: 'users', id: ed, overrideAccess: true })).claudeAccess).toBe(true)
  const jwt = await signIn('ed')
  await cms.request(`/api/users/${ed}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: `JWT ${jwt}` }, body: JSON.stringify({ claudeAccess: false }) })
  expect((await cms.payload.findByID({ collection: 'users', id: ed, overrideAccess: true })).claudeAccess).toBe(true)
  const boss = await signIn('boss')
  await cms.request(`/api/users/${ed}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: `JWT ${boss}` }, body: JSON.stringify({ claudeAccess: false }) })
  expect((await cms.payload.findByID({ collection: 'users', id: ed, overrideAccess: true })).claudeAccess).toBe(false)
  await setClaudeAccess(ed, true)
})

it('REQ-091: editors see their own Claude connections, admins see everyone’s', async () => {
  await connect('ed')
  await connect('boss')
  const ed = await userId('ed')
  const list = async (who: string) => (await (await cms.request('/api/oauth-tokens?limit=100', { headers: { authorization: `JWT ${await signIn(who)}` } })).json()).docs
  const own = await list('ed')
  expect(own.length).toBeGreaterThan(0)
  expect(own.every((row: { user: { id: string } | string }) => (typeof row.user === 'object' ? row.user.id : row.user) === ed)).toBe(true)
  expect((await list('boss')).length).toBeGreaterThan(own.length)
})

/** Calls one tool and returns its answer, or the refusal text. */
const call = async (token: string, name: string, args: object = {}) => {
  const { body } = await mcp(token, 'tools/call', { name, arguments: args })
  const result = body.result ?? body.error
  const raw = result.content?.[0]?.text ?? result.message
  let parsed: unknown = raw
  try { parsed = JSON.parse(raw) } catch {}
  return { isError: Boolean(result.isError || body.error), value: parsed as Record<string, unknown> & string }
}

it('REQ-088: Claude can read what a page or list holds, and settings are not on offer', async () => {
  const { access_token } = await connect('ed')
  const names = (await mcp(access_token, 'tools/list')).body.result.tools.map((t: { name: string }) => t.name)
  expect(names).toEqual(expect.arrayContaining(['describe', 'listItems', 'getItem', 'createItem', 'updateItem', 'getPage', 'updatePage']))
  const index = (await call(access_token, 'describe')).value as unknown as { lists: object; pages: object }
  expect(Object.keys(index.pages)).toEqual(['home', 'about', 'services-page', 'blog-page', 'site-text'])
  const service = (await call(access_token, 'describe', { list: 'services' })).value as Record<string, { type: string; required?: boolean }>
  expect(service.title).toMatchObject({ type: 'text', required: true })
  const home = (await call(access_token, 'describe', { page: 'home' })).value as Record<string, { type: string }>
  expect(home.hero.type).toBe('group')
  for (const page of ['brand', 'search-tracking', 'company-details', 'header-footer'])
    expect((await call(access_token, 'getPage', { page })).isError, page).toBe(true)
})

it('REQ-088, REQ-091: Claude drafts a service, changes it and publishes it, and the log says via Claude', async () => {
  const { access_token } = await connect('ed')
  const made = await call(access_token, 'createItem', { list: 'services', data: { title: 'Golden visa help', type: 'main', position: 9 } })
  expect(made.isError, JSON.stringify(made.value)).toBe(false)
  const id = made.value.id as string
  // What a visitor can read: drafts never show.
  const live = async () => (await cms.payload.find({ collection: 'services', where: { id: { equals: id } }, overrideAccess: false })).docs
  expect(await live()).toHaveLength(0)

  const upd = await call(access_token, 'updateItem', { list: 'services', id, changes: { description: 'Ten years in the UAE.' } })
  expect(upd.isError, String(upd.value)).toBe(false)
  const draft = (await call(access_token, 'getItem', { list: 'services', id })).value
  expect(draft).toMatchObject({ title: 'Golden visa help', description: 'Ten years in the UAE.', _status: 'draft' })

  const early = await call(access_token, 'updateItem', { list: 'services', id, changes: {}, publish: true })
  expect(early.value).toContain('image: This field is required.') // Claude is told what is missing.
  const rest = { tag: 'VISA', image: await addPicture(cms), keyFeatures: [{ text: 'Ten years' }], steps: [{ title: 'Apply', description: 'Send the papers' }] }
  const pub = await call(access_token, 'updateItem', { list: 'services', id, changes: rest, publish: true })
  expect(pub.isError, String(pub.value)).toBe(false)
  expect((await live())[0]).toMatchObject({ title: 'Golden visa help', description: 'Ten years in the UAE.' })
  expect((await call(access_token, 'listItems', { list: 'services', search: 'Golden' })).value).toEqual([
    expect.objectContaining({ id, status: 'published' }),
  ])

  const log = await cms.payload.find({ collection: 'action-log', where: { itemId: { equals: id } }, overrideAccess: true })
  expect(log.docs.length).toBeGreaterThan(0)
  expect(log.docs.every((e) => e.person === 'Ed (ed@example.com) via Claude')).toBe(true)
})

it('REQ-088: a page change merges into its section, stays a draft, and publishing names any missing fields', async () => {
  const { access_token } = await connect('ed')
  await cms.payload.updateGlobal({ slug: 'home', data: { hero: { before: 'Start here', subheading: 'Old line' } }, draft: true, overrideAccess: true })
  expect((await call(access_token, 'updatePage', { page: 'home', changes: { hero: { subheading: 'New line' } } })).isError).toBe(false)
  expect((await call(access_token, 'getPage', { page: 'home' })).value.hero).toMatchObject({ before: 'Start here', subheading: 'New line' })
  const publish = await call(access_token, 'updatePage', { page: 'home', changes: {}, publish: true })
  expect(publish.isError).toBe(true)
  expect(publish.value).toContain('hero.highlight: This field is required.')
})

it('REQ-088: Claude works with the person’s own rights, so an editor cannot bin a service', async () => {
  const { access_token } = await connect('ed')
  const names = (await mcp(access_token, 'tools/list')).body.result.tools.map((t: { name: string }) => t.name)
  expect(names.some((n: string) => /delete/i.test(n))).toBe(false)
  const res = await call(access_token, 'getItem', { list: 'services', id: '000000000000000000000000' })
  expect(res.isError).toBe(true)
})

it('REQ-088: Claude writes a blog post in Markdown, reads it back, and an edit keeps its picture', async () => {
  const { access_token } = await connect('ed')
  const picture = await addPicture(cms, 'Dubai skyline at dusk')
  const found = (await call(access_token, 'searchImages', { search: 'skyline' })).value as unknown as { id: string }[]
  expect(found.map((p) => p.id)).toContain(picture)
  const category = await call(access_token, 'createItem', { list: 'categories', data: { title: 'Visas', position: 1 } })
  expect(category.value.result).toContain('on the website now') // No drafts in this list.
  const author = await call(access_token, 'createItem', { list: 'authors', data: { name: 'Sam' } })

  const content = `# Getting a golden visa\n\nIt takes **ten years** and *some* paperwork.\n\n[[picture:${picture}]]\n\n- Passport\n- Photo\n\nSee [our visa service](/services/visa).`
  const made = await call(access_token, 'createItem', {
    list: 'posts',
    data: { title: 'Golden visa guide', excerpt: 'All you need.', content, category: category.value.id, author: author.value.id, image: picture },
  })
  expect(made.isError, String(made.value)).toBe(false)
  const id = made.value.id as string

  const stored = (await cms.payload.findByID({ collection: 'posts', id, draft: true, overrideAccess: true, depth: 0 })).content as unknown as { root: { children: { type: string; tag?: string; value?: unknown }[] } }
  const kinds = stored.root.children.map((n) => n.tag ?? n.type)
  expect(kinds).toEqual(['h2', 'paragraph', 'upload', 'ul', 'paragraph'])
  expect(stored.root.children[2].value).toBe(picture)

  const back = (await call(access_token, 'getItem', { list: 'posts', id })).value.content as string
  expect(back).toContain('## Getting a golden visa')
  expect(back).toContain(`[[picture:${picture}]]`)
  expect(back).toContain('**ten years**')
  expect(back).toContain('[our visa service](/services/visa)')

  const edited = back.replace('some', 'a little')
  expect((await call(access_token, 'updateItem', { list: 'posts', id, changes: { content: edited }, publish: true })).isError).toBe(false)
  const live = (await cms.payload.findByID({ collection: 'posts', id, overrideAccess: true, depth: 0 })).content as unknown as { root: { children: { type: string }[] } }
  expect(live.root.children.map((n) => n.type)).toContain('upload')
  expect(JSON.stringify(live)).toContain('a little')
})

it('REQ-088: unsafe links, outside pictures and unknown pictures are refused with the reason', async () => {
  const { access_token } = await connect('ed')
  const post = (await cms.payload.find({ collection: 'posts', limit: 1, overrideAccess: true, draft: true })).docs[0]
  for (const [content, reason] of [
    ['[click](javascript:alert(1))', 'link addresses'],
    ['![x](https://example.com/a.png)', '[[picture:ID]]'],
    ['[[picture:000000000000000000000000]]', 'No picture with these IDs'],
  ]) {
    const res = await call(access_token, 'updateItem', { list: 'posts', id: post.id, changes: { content } })
    expect(res.isError, content).toBe(true)
    expect(String(res.value)).toContain(reason)
  }
})

it('REQ-088: an editor can change alt text, but redirects and new legal pages stay with admins', async () => {
  const ed = (await connect('ed')).access_token
  const picture = await addPicture(cms)
  expect((await call(ed, 'updateImageAlt', { id: picture, alt: 'A red door in Deira' })).isError).toBe(false)
  expect((await cms.payload.findByID({ collection: 'media', id: picture, overrideAccess: true })).alt).toBe('A red door in Deira')
  expect((await call(ed, 'createItem', { list: 'redirects', data: { from: '/old', to: '/new' } })).isError).toBe(true)
  expect((await call(ed, 'listItems', { list: 'redirects' })).isError).toBe(true)
  expect((await call(ed, 'createItem', { list: 'legal-pages', data: { title: 'Cookies', content: 'Text' } })).isError).toBe(true)
  const boss = (await connect('boss')).access_token
  const made = await call(boss, 'createItem', { list: 'redirects', data: { from: '/old-page', to: '/about' } })
  expect(made.isError, String(made.value)).toBe(false)
})

/** A complete, published service an editor can work with. */
const readyService = async (title: string) =>
  (await cms.payload.create({
    collection: 'services',
    overrideAccess: true,
    data: { title, type: 'main', position: 5, tag: 'T', description: 'D', image: await addPicture(cms), keyFeatures: [{ text: 'A' }], steps: [{ title: 'A', description: 'B' }], _status: 'published' } as never,
  })).id
const visible = async (collection: 'services' | 'posts', id: string) =>
  (await cms.payload.find({ collection, where: { id: { equals: id } }, overrideAccess: false })).docs.length > 0

it('REQ-089: Claude unpublishes (admins only, as in the admin) and publishes again, and publishing an unready draft names what to fix', async () => {
  const { access_token } = await connect('ed')
  const id = await readyService('Company setup')
  // The CMS's own rule: only an admin takes something off the website.
  expect((await call(access_token, 'unpublish', { list: 'services', id })).value).toContain('Only an admin can take this off the website.')
  expect(await visible('services', id)).toBe(true)
  const boss = (await connect('boss')).access_token
  const off = await call(boss, 'unpublish', { list: 'services', id })
  expect(off.isError, String(off.value)).toBe(false)
  expect(await visible('services', id)).toBe(false)
  expect((await call(access_token, 'publish', { list: 'services', id })).isError).toBe(false)
  expect(await visible('services', id)).toBe(true)

  const draft = (await call(access_token, 'createItem', { list: 'services', data: { title: 'Half done', type: 'main', position: 6 } })).value.id
  const refused = await call(access_token, 'publish', { list: 'services', id: draft })
  expect(refused.isError).toBe(true)
  expect(refused.value).toContain('image: This field is required.')
  expect((await call(access_token, 'unpublish', { list: 'categories', id: 'x' })).value).toContain('no drafts')
  expect((await call(access_token, 'schedule', { page: 'home', action: 'unpublish', when: '2099-01-01 10:00' })).value).toContain('cannot be unpublished')
})

it('REQ-089: a schedule uses Payload’s own job, in Dubai time, is logged via Claude, and can be cancelled', async () => {
  const { access_token } = await connect('ed')
  const id = await readyService('Tax filing')
  expect((await call(access_token, 'schedule', { list: 'services', id, when: '2020-01-01 10:00' })).value).toContain('not in the future')
  expect((await call(access_token, 'schedule', { list: 'services', id, when: 'next tuesday' })).value).toContain('YYYY-MM-DD HH:mm')

  const set = await call(access_token, 'schedule', { list: 'services', id, action: 'unpublish', when: '2099-03-01 09:30' })
  expect(set.isError, String(set.value)).toBe(false)
  expect(set.value.result).toBe('Unpublishes on 1 Mar 2099, 09:30 (Dubai).')
  const jobs = await cms.payload.find({ collection: 'payload-jobs', where: { 'input.doc.value': { equals: id } }, overrideAccess: true })
  expect(jobs.docs).toHaveLength(1)
  expect(jobs.docs[0]).toMatchObject({ taskSlug: 'schedulePublish', waitUntil: '2099-03-01T05:30:00.000Z' })

  const listed = (await call(access_token, 'listSchedules', { list: 'services', id })).value as unknown as { scheduleId: string; action: string }[]
  expect(listed).toEqual([expect.objectContaining({ action: 'unpublish', when: '1 Mar 2099, 09:30 (Dubai)' })])
  expect((await call(access_token, 'cancelSchedule', { scheduleId: String(listed[0].scheduleId) })).isError).toBe(false)
  expect((await call(access_token, 'listSchedules', { list: 'services', id })).value).toEqual([])

  const log = await cms.payload.find({ collection: 'action-log', where: { itemId: { equals: id } }, overrideAccess: true, sort: 'createdAt' })
  const actions = log.docs.map((e) => `${e.action} ${e.person}`)
  expect(actions).toContain('scheduled Ed (ed@example.com) via Claude')
  expect(actions).toContain('schedule cancelled Ed (ed@example.com) via Claude')
})

it('REQ-090: Claude can only move things to the bin and back, never delete them, and only where the role allows', async () => {
  const { access_token } = await connect('ed')
  const names = (await mcp(access_token, 'tools/list')).body.result.tools.map((t: { name: string }) => t.name)
  expect(names.filter((n: string) => /delete|remove|empty|purge/i.test(n))).toEqual([])

  const testimonial = (await call(access_token, 'createItem', { list: 'testimonials', data: { name: 'Aisha', role: 'Owner', company: 'A', quote: 'Great', rating: '5', place: { fromLeft: 10, fromTop: 10 } } })).value.id as string
  expect((await call(access_token, 'moveToBin', { list: 'testimonials', id: testimonial })).isError).toBe(false)
  const binned = await cms.payload.findByID({ collection: 'testimonials', id: testimonial, trash: true, overrideAccess: true })
  expect(binned.deletedAt).toBeTruthy()
  expect((await call(access_token, 'restoreFromBin', { list: 'testimonials', id: testimonial })).isError).toBe(false)
  expect((await cms.payload.findByID({ collection: 'testimonials', id: testimonial, overrideAccess: true })).deletedAt).toBeFalsy()

  // Services only go to the bin by an admin's hand, in the admin or through Claude.
  const service = await readyService('Bank account')
  expect((await call(access_token, 'moveToBin', { list: 'services', id: service })).isError).toBe(true)
  expect(await visible('services', service)).toBe(true)
  expect((await call(access_token, 'moveToBin', { list: 'redirects', id: 'x' })).value).toContain('no bin')
  // A change can't sneak the bin date in either.
  await call(access_token, 'updateItem', { list: 'services', id: service, changes: { deletedAt: new Date().toISOString() }, publish: true })
  expect(await visible('services', service)).toBe(true)
})

it('REQ-091: the server log names the person, tool, item and result of each call, and why a request was refused, never the content', async () => {
  const { access_token } = await connect('ed')
  const lines: string[] = []
  const info = vi.spyOn(cms.payload.logger, 'info').mockImplementation(((msg: unknown) => void lines.push(String(msg))) as never)
  const warn = vi.spyOn(cms.payload.logger, 'warn').mockImplementation(((msg: unknown) => void lines.push(String(msg))) as never)
  try {
    const secret = 'A private sentence that must stay out of the log'
    const made = await call(access_token, 'createItem', { list: 'categories', data: { title: secret, position: 7 } })
    const ed = await userId('ed')
    expect(lines).toContain(`[mcp] tool tool=createItem user=${ed} item=${made.value.id} result=saved`)
    const refused = await json('/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'describe', arguments: { note: secret } } }, {
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${access_token}`,
      'mcp-protocol-version': '2099-01-01',
    })
    expect(refused.status).toBe(400)
    const line = lines.find((l) => l.startsWith('[mcp] request refused'))
    expect(line).toContain('status=400 method=POST')
    expect(line).toContain('version=2099-01-01')
    expect(line).toContain('reason=Bad Request: Unsupported protocol version: 2099-01-01')
    expect(lines.join('\n')).not.toContain(secret)
  } finally {
    info.mockRestore()
    warn.mockRestore()
  }
})

/** A complete Search and tracking page, so a change to one field can be saved. */
const searchTrackingReady = (extra: object = {}) =>
  cms.payload.updateGlobal({ slug: 'search-tracking', overrideAccess: true, data: { defaultTitle: 'Emirate Hub', defaultDescription: 'Business setup in the UAE.', ...extra } as never })

it('REQ-093: admins change settings through Claude, live at once; editors don’t get the tools', async () => {
  await searchTrackingReady()
  const ed = (await connect('ed')).access_token
  const edTools = (await mcp(ed, 'tools/list')).body.result.tools.map((t: { name: string }) => t.name)
  expect(edTools).not.toContain('getSettings')
  expect(edTools).not.toContain('updateSettings')
  expect((await call(ed, 'updateSettings', { settings: 'brand', changes: { primary: '#000000' } })).isError).toBe(true)

  const boss = (await connect('boss')).access_token
  const fields = (await call(boss, 'getSettings', { settings: 'search-tracking', describe: true })).value as unknown as { fields: Record<string, unknown> }
  expect(fields.fields.defaultTitle).toBeTruthy()
  const saved = await call(boss, 'updateSettings', { settings: 'search-tracking', changes: { siteName: 'Emirate Hub test' } })
  expect(saved.isError, String(saved.value)).toBe(false)
  expect((await cms.payload.findGlobal({ slug: 'search-tracking', overrideAccess: true })).siteName).toBe('Emirate Hub test')
  const log = await cms.payload.find({ collection: 'action-log', where: { area: { equals: 'Search and tracking' } }, overrideAccess: true, sort: '-createdAt', limit: 1 })
  expect(log.docs[0].person).toBe('Boss (boss@example.com) via Claude')
})

it('REQ-093: tracking IDs and ownership codes can’t be read or changed through Claude, and survive other changes', async () => {
  await searchTrackingReady({ googleCode: 'google-code-1234567', tagManager: { on: true, code: 'GTM-ABC1234' }, pixel: { on: true, code: '123456789012345' } })
  const boss = (await connect('boss')).access_token
  const read = JSON.stringify((await call(boss, 'getSettings', { settings: 'search-tracking' })).value)
  const described = JSON.stringify((await call(boss, 'getSettings', { settings: 'search-tracking', describe: true })).value)
  for (const secret of ['googleCode', 'bingCode', 'tagManager', 'analytics', 'pixel', 'GTM-ABC1234', 'google-code-1234567']) {
    expect(read, secret).not.toContain(secret)
    expect(described, secret).not.toContain(secret)
  }
  for (const changes of [{ pixel: { on: false } }, { googleCode: 'x' }, { tagManager: { code: 'GTM-EVIL123' } }]) {
    const res = await call(boss, 'updateSettings', { settings: 'search-tracking', changes })
    expect(res.isError).toBe(true)
    expect(String(res.value)).toContain('only be changed in the admin')
  }
  expect((await call(boss, 'updateSettings', { settings: 'search-tracking', changes: { defaultTitle: 'Business setup in the UAE' } })).isError).toBe(false)
  const after = await cms.payload.findGlobal({ slug: 'search-tracking', overrideAccess: true })
  expect(after).toMatchObject({ googleCode: 'google-code-1234567', tagManager: { on: true, code: 'GTM-ABC1234' }, pixel: { on: true, code: '123456789012345' }, defaultTitle: 'Business setup in the UAE' })
})

it('REQ-094: Claude lists a service’s versions and puts an earlier one back as a draft, leaving the website as it was', async () => {
  const { access_token } = await connect('ed')
  const id = await readyService('Visa renewal')
  await call(access_token, 'updateItem', { list: 'services', id, changes: { description: 'Second wording', seo: { title: 'A later search title' } }, publish: true })
  await call(access_token, 'updateItem', { list: 'services', id, changes: { description: 'Third wording' }, publish: true })

  const versions = (await call(access_token, 'listVersions', { list: 'services', id })).value as unknown as { versionId: string; saved: string; status: string }[]
  expect(versions.length).toBeGreaterThanOrEqual(3)
  expect(versions[0].saved).toMatch(/\(Dubai\)$/)
  const first = versions[versions.length - 1]
  const restored = await call(access_token, 'restoreVersion', { list: 'services', id, versionId: String(first.versionId) })
  expect(restored.isError, String(restored.value)).toBe(false)

  const draft = await cms.payload.findByID({ collection: 'services', id, draft: true, overrideAccess: true })
  expect(draft).toMatchObject({ description: 'D', _status: 'draft' })
  // A field the old version left empty is empty again, not kept from today.
  expect((draft as { seo?: { title?: string | null } }).seo?.title ?? null).toBeNull()
  const live = await cms.payload.findByID({ collection: 'services', id, draft: false, overrideAccess: true })
  expect(live.description).toBe('Third wording')

  // A version of another item is refused.
  const other = await readyService('Other')
  const otherVersion = (await call(access_token, 'listVersions', { list: 'services', id: other })).value as unknown as { versionId: string }[]
  expect((await call(access_token, 'restoreVersion', { list: 'services', id, versionId: String(otherVersion[0].versionId) })).value).toContain('No version with that ID')
})

it('REQ-094: a page version comes back as a draft too', async () => {
  const { access_token } = await connect('ed')
  await cms.payload.updateGlobal({ slug: 'about', data: { hero: { title: 'First title' } } as never, draft: true, overrideAccess: true })
  await cms.payload.updateGlobal({ slug: 'about', data: { hero: { title: 'Second title' } } as never, draft: true, overrideAccess: true })
  const versions = (await call(access_token, 'listVersions', { page: 'about' })).value as unknown as { versionId: string }[]
  const older = versions.find((_, i) => i === 1)!
  expect((await call(access_token, 'restoreVersion', { page: 'about', versionId: String(older.versionId) })).isError).toBe(false)
  const about = (await cms.payload.findGlobal({ slug: 'about', draft: true, overrideAccess: true })) as unknown as { hero?: { title?: string }; _status?: string }
  expect(about.hero?.title).toBe('First title')
  expect(about._status).toBe('draft')
})

it('REQ-095: Claude gives the same preview link as the admin’s Preview button', async () => {
  const { access_token } = await connect('ed')
  const id = await readyService('Golden visa')
  const webName = (await cms.payload.findByID({ collection: 'services', id, overrideAccess: true })).webName
  const link = (await call(access_token, 'getPreviewLink', { list: 'services', id })).value as unknown as { link: string; note: string }
  expect(link.link).toBe(`${SITE}/preview?path=${encodeURIComponent(`/services/${webName}`)}`)
  expect(link.note).toContain('signed in')
  expect(((await call(access_token, 'getPreviewLink', { page: 'about' })).value as unknown as { link: string }).link).toBe(`${SITE}/preview?path=%2Fabout`)
  expect((await call(access_token, 'getPreviewLink', { list: 'redirects', id: 'x' })).value).toContain('no page to preview')
})

it('REQ-096: the check runs through Claude, warns only, and nothing is blocked', async () => {
  const { access_token } = await connect('ed')
  const id = (await call(access_token, 'createItem', { list: 'services', data: { title: 'Half ready', type: 'main', position: 8 } })).value.id as string
  const result = (await call(access_token, 'checkContent', { list: 'services', id })).value as unknown as { warnings: string[]; googleTitle: string }
  expect(result.googleTitle).toContain('Half ready')
  const refusal = result.warnings.find((w) => w.startsWith('Publishing will be refused'))
  expect(refusal, JSON.stringify(result.warnings)).toMatch(/: tag, description, image, keyFeatures, steps\.$/)
  // A warning never stops anything: a complete service with a short description still publishes.
  const ready = await readyService('Short description')
  const readyWarnings = (await call(access_token, 'checkContent', { list: 'services', id: ready })).value.warnings as unknown as string[]
  expect(readyWarnings.some((w) => w.startsWith('Publishing will be refused')), JSON.stringify(readyWarnings)).toBe(false)
  // #289: an additional service doesn't need a picture, so it isn't named.
  const extra = (await call(access_token, 'createItem', { list: 'services', data: { title: 'Extra', type: 'additional', position: 9 } })).value.id as string
  const extraWarnings = (await call(access_token, 'checkContent', { list: 'services', id: extra })).value.warnings as unknown as string[]
  expect(extraWarnings.find((w) => w.startsWith('Publishing will be refused')) ?? '').not.toContain('image')
  expect(readyWarnings, JSON.stringify(readyWarnings)).toContainEqual(expect.stringMatching(/only 1 characters/))
  expect((await call(access_token, 'publish', { list: 'services', id: ready })).isError).toBe(false)
})

const problems = async () => (await cms.payload.find({ collection: 'mcp-problems', sort: '-createdAt', limit: 50, overrideAccess: true })).docs
const clearProblems = () => cms.payload.db.deleteMany({ collection: 'mcp-problems', where: {} })

it('REQ-097: a reused sign-in, a limit hit and an odd refusal are recorded; normal refusals and the version handshake are not', async () => {
  await clearProblems()
  const first = await connect('ed')
  const { body: next } = await exchange({ grant_type: 'refresh_token', refresh_token: first.refresh_token, client_id: first.clientId })
  await exchange({ grant_type: 'refresh_token', refresh_token: first.refresh_token, client_id: first.clientId })
  const revoked = (await problems()).find((p) => p.event === 'Claude connection revoked')
  expect(revoked?.person).toBe('Ed')
  expect(revoked?.reason).toContain('refresh token reused')
  expect(next.access_token).toBeTruthy()

  const { access_token } = await connect('ed')
  await clearProblems()
  // Normal refusals: a missing field, a not-allowed list, the protocol version handshake.
  await call(access_token, 'publish', { list: 'services', id: (await call(access_token, 'createItem', { list: 'services', data: { title: 'X', type: 'main', position: 1 } })).value.id })
  await call(access_token, 'updateSettings', { settings: 'brand', changes: {} })
  await json('/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }, { accept: 'application/json, text/event-stream', authorization: `Bearer ${access_token}`, 'mcp-protocol-version': '2099-01-01' })
  expect(await problems()).toEqual([])

  // Broken JSON is answered at once (it used to hang), and only logged: anyone can send it.
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${access_token}` }
  const broken = await cms.request('/api/mcp', { method: 'POST', headers, body: '{"broken": ' })
  expect(broken.status).toBe(400)
  expect((await broken.json()).error.code).toBe(-32700)
  // Without a token the body isn't read: the answer is the sign-in challenge.
  expect((await cms.request('/api/mcp', { method: 'POST', headers: { ...headers, authorization: '' }, body: '{"broken": ' })).status).toBe(401)
  expect(await problems()).toEqual([])

  // An odd refusal from someone signed in (JSON, but not JSON-RPC) and the per-person limit are recorded.
  const secret = 'a private sentence that must stay out'
  await cms.request('/api/mcp', { method: 'POST', headers, body: `{"not json-rpc": "${secret}"}` })
  for (let i = 0; i < 61; i++) await call(access_token, 'myClaudeAccess')
  const events = (await problems()).map((p) => p.event)
  expect(events).toContain('Too many actions in a minute')
  expect(events.some((e) => /^Request refused \(4\d\d\)$/.test(e))).toBe(true)
  expect(JSON.stringify(await problems())).not.toContain(secret)
})

it('REQ-097: only admins see connector problems, on the dashboard and through the API', async () => {
  await clearProblems()
  const admin = await cms.payload.find({ collection: 'users', where: { email: { equals: 'boss@example.com' } }, overrideAccess: true })
  const editor = await cms.payload.find({ collection: 'users', where: { email: { equals: 'ed@example.com' } }, overrideAccess: true })
  const { ClaudeProblems } = await import('../../../src/cms/admin/ClaudeProblems')
  expect(await ClaudeProblems({ payload: cms.payload, user: admin.docs[0] as never })).toBeNull() // None, nothing shows.
  const { recordProblem } = await import('../../../src/cms/mcp/problems')
  await recordProblem({ payload: cms.payload, user: null } as never, 'Tool publish failed', 'Database unavailable')
  expect(JSON.stringify(await ClaudeProblems({ payload: cms.payload, user: admin.docs[0] as never }))).toContain('Database unavailable')
  expect(await ClaudeProblems({ payload: cms.payload, user: editor.docs[0] as never })).toBeNull()
  for (const who of ['ed', null]) {
    const res = await cms.request('/api/mcp-problems', { headers: who ? { authorization: `JWT ${await signIn(who)}` } : {} })
    expect([401, 403]).toContain(res.status)
  }
  const boss = await (await cms.request('/api/mcp-problems', { headers: { authorization: `JWT ${await signIn('boss')}` } })).json()
  expect(boss.docs).toHaveLength(1)
  const created = await cms.request('/api/mcp-problems', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `JWT ${await signIn('boss')}` }, body: '{"event":"fake"}' })
  expect(created.status).toBe(403)
})
