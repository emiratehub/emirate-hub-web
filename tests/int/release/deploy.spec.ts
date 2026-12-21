import { spawnSync } from 'node:child_process'
import { chmod, mkdir, mkdtemp, readdir, readFile, rm, utimes, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, expect, it } from 'vitest'

const SCRIPTS = path.resolve('scripts/server')
const made: string[] = []
afterEach(async () => Promise.all(made.splice(0).map((dir) => rm(dir, { recursive: true, force: true }))))

/** Stand-ins for the server's tools. Each logs its call; curl answers what FAKE_HEALTH and FAKE_PAGE say. */
const FAKES: Record<string, string> = {
  pm2: 'echo "pm2 $*" >> "$FAKE_LOG"',
  nginx: 'echo "nginx $*" >> "$FAKE_LOG"; [ "$1" = -t ] && exit "${FAKE_NGINX_T:-0}"; exit 0',
  systemctl: 'echo "systemctl $*" >> "$FAKE_LOG"',
  sleep: 'exit 0',
  df: 'echo "Avail"; echo "${FAKE_DF:-10000000}"',
  curl: `url="\${@: -1}"; echo "curl $*" >> "$FAKE_LOG"
case "$*" in *"-w"*) ;; *) echo '<urlset><loc>https://new.example/</loc><loc>https://new.example/about</loc></urlset>'; exit 0;; esac
case "$url" in */api/health) printf '%s' "\${FAKE_HEALTH:-200}";; *) printf '%s' "\${FAKE_PAGE:-200}";; esac`,
}

const server = async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'server-'))
  made.push(root)
  const bin = path.join(root, 'bin')
  await mkdir(bin)
  for (const [name, body] of Object.entries(FAKES)) {
    await writeFile(path.join(bin, name), `#!/usr/bin/env bash\n${body}\n`)
    await chmod(path.join(bin, name), 0o755)
  }
  const home = path.join(root, 'ehw')
  await mkdir(path.join(home, 'shared'), { recursive: true })
  await writeFile(path.join(home, 'shared/.env'), 'REFRESH_SECRET=only-for-tests\n')
  const upstream = path.join(root, 'ehw-upstream.conf')
  const log = path.join(root, 'calls.log')
  const env = (extra: Record<string, string> = {}) => ({
    ...process.env, PATH: `${bin}:${process.env.PATH}`, EHW_HOME: home, EHW_UPSTREAM_FILE: upstream, EHW_SUDO: '',
    EHW_NODE: '/bin/true', EHW_DRAIN: '0', EHW_HEALTH_WAIT: '4', FAKE_LOG: log, ...extra,
  })
  const pack = async (version: string) => {
    const dir = await mkdtemp(path.join(tmpdir(), 'pkg-'))
    made.push(dir)
    await writeFile(path.join(dir, 'server.js'), '')
    await writeFile(path.join(dir, 'release.json'), JSON.stringify({ version, commit: 'abc', builtAt: '2026-12-22T00:00:00.000Z' }))
    const file = path.join(root, `release-${version}.tar.gz`)
    spawnSync('tar', ['-czf', file, '-C', dir, '.'])
    return file
  }
  const run = (script: string, args: string[], extra?: Record<string, string>) => {
    const result = spawnSync('bash', [path.join(SCRIPTS, script), ...args], { env: env(extra), encoding: 'utf8' })
    return { code: result.status, out: `${result.stdout}${result.stderr}` }
  }
  const deploy = async (version: string, extra?: Record<string, string>) => run('deploy.sh', [await pack(version)], extra)
  const calls = async () => (existsSync(log) ? await readFile(log, 'utf8') : '')
  const read = async (file: string) => (existsSync(file) ? (await readFile(file, 'utf8')).trim() : '')
  return { home, upstream, deploy, run, calls, active: () => read(path.join(home, 'active')), nginx: () => read(upstream) }
}

/** A moment in the past, one second apart per release, so the release unpacked just now is always the newest. */
const at = (second: number) => new Date(Date.now() - (100 - second) * 1000)

it('REQ-061 (#222): a healthy release starts on the spare port, nginx switches and reloads, and the old one stops', async () => {
  const s = await server()
  expect((await s.deploy('v2026.12.22-1')).code).toBe(0)
  expect(await s.active()).toBe('blue v2026.12.22-1')
  expect(await s.nginx()).toBe('upstream ehw_upstream { server 127.0.0.1:3010; }')
  let calls = await s.calls()
  expect(calls).toMatch(/pm2 start .*v2026\.12\.22-1\/server\.js --name ehw-blue .*--node-args=--env-file=.*\/shared\/\.env/)
  expect(calls).toMatch(/nginx -t/)
  expect(calls).toMatch(/systemctl reload nginx/)
  expect(calls).toMatch(/-X POST -H x-refresh-secret: only-for-tests http:\/\/127\.0\.0\.1:3010\/site-refresh/)
  expect(calls).toMatch(/127\.0\.0\.1:3010\/about/)
  expect((await s.deploy('v2026.12.22-2')).code).toBe(0)
  expect(await s.active()).toBe('green v2026.12.22-2')
  expect(await s.nginx()).toBe('upstream ehw_upstream { server 127.0.0.1:3011; }')
  calls = await s.calls()
  expect(calls.indexOf('pm2 delete ehw-blue', calls.indexOf('--name ehw-green'))).toBeGreaterThan(0)
})

it('REQ-061 (#222): settings are never run as shell, so an Atlas address with & in it is safe', async () => {
  const s = await server()
  const mark = path.join(s.home, 'ran')
  await writeFile(path.join(s.home, 'shared/.env'), `DATABASE_URL=mongodb+srv://u:p@h.example/db?retryWrites=true&touch ${mark}\nREFRESH_SECRET="only-for-tests"\n`)
  expect((await s.deploy('v2026.12.22-1')).code).toBe(0)
  expect(existsSync(mark)).toBe(false)
  expect(await s.calls()).toMatch(/x-refresh-secret: only-for-tests http/)
})

it('REQ-061 (#222): a release whose / answers 500 is stopped and nginx is not touched (exit 2)', async () => {
  const s = await server()
  await s.deploy('v2026.12.22-1')
  const before = await s.nginx()
  const result = await s.deploy('v2026.12.22-2', { FAKE_PAGE: '500' })
  expect(result.code).toBe(2)
  expect(result.out).toMatch(/answered 500/)
  expect(result.out).toMatch(/ehw-blue \(v2026\.12\.22-1\) still serves/)
  expect(await s.nginx()).toBe(before)
  expect(await s.active()).toBe('blue v2026.12.22-1')
  expect(await s.calls()).toMatch(/pm2 delete ehw-green\s*$/)
})

it("REQ-061 (#222): a release whose health check never answers 200 isn't switched to (exit 2)", async () => {
  const s = await server()
  const result = await s.deploy('v2026.12.22-1', { FAKE_HEALTH: '503' })
  expect(result.code).toBe(2)
  expect(await s.nginx()).toBe('')
  expect(await s.active()).toBe('')
})

it('REQ-061 (#222): a second deploy while the lock is held exits 3 and changes nothing', async () => {
  const s = await server()
  await mkdir(path.join(s.home, 'deploy.lock'))
  const result = await s.deploy('v2026.12.22-1')
  expect(result.code).toBe(3)
  expect(existsSync(path.join(s.home, 'releases/v2026.12.22-1'))).toBe(false)
  expect(await s.calls()).not.toMatch(/pm2/)
})

it('REQ-061 (#222): under 2 GB free, the deploy exits 4 before unpacking', async () => {
  const s = await server()
  const result = await s.deploy('v2026.12.22-1', { FAKE_DF: String(1024 * 1024) })
  expect(result.code).toBe(4)
  expect(result.out).toMatch(/1024 MB free/)
  expect(existsSync(path.join(s.home, 'releases/v2026.12.22-1'))).toBe(false)
})

it('REQ-061 (#222): nginx refusing the new setting puts the old one back and stops the new release (exit 5)', async () => {
  const s = await server()
  await s.deploy('v2026.12.22-1')
  const result = await s.deploy('v2026.12.22-2', { FAKE_NGINX_T: '1' })
  expect(result.code).toBe(5)
  expect(await s.nginx()).toBe('upstream ehw_upstream { server 127.0.0.1:3010; }')
  expect(await s.active()).toBe('blue v2026.12.22-1')
})

it('REQ-061 (#222): only the newest 3 releases are kept, and never the live one', async () => {
  const s = await server()
  for (let n = 1; n <= 5; n += 1) {
    expect((await s.deploy(`v2026.12.22-${n}`)).code).toBe(0)
    // ls -t sorts by time; one second apart, as real releases are.
    await utimes(path.join(s.home, `releases/v2026.12.22-${n}`), at(n), at(n))
  }
  expect((await readdir(path.join(s.home, 'releases'))).sort()).toEqual(['v2026.12.22-3', 'v2026.12.22-4', 'v2026.12.22-5'])
})

it('REQ-061 (#222): rollback starts the previous release on the other port and switches nginx back', async () => {
  const s = await server()
  await s.deploy('v2026.12.22-1')
  await utimes(path.join(s.home, 'releases/v2026.12.22-1'), at(1), at(1))
  await s.deploy('v2026.12.22-2')
  expect(await s.active()).toBe('green v2026.12.22-2')
  const result = s.run('rollback.sh', [])
  expect(result.code).toBe(0)
  expect(await s.active()).toBe('blue v2026.12.22-1')
  expect(await s.nginx()).toBe('upstream ehw_upstream { server 127.0.0.1:3010; }')
})

it('REQ-061 (#222): a package whose name is not a release version is refused before anything runs', async () => {
  const s = await server()
  const result = s.run('deploy.sh', ['/tmp/release-latest.tar.gz'])
  expect(result.code).toBe(1)
  expect(await s.calls()).toBe('')
})
