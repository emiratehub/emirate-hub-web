import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { chmod, copyFile, lstat, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, expect, it } from 'vitest'

const SCRIPTS = path.resolve('scripts/server')
const made: string[] = []
afterEach(async () => Promise.all(made.splice(0).map((dir) => rm(dir, { recursive: true, force: true }))))

/** Stand-ins for the server's tools. Each logs its call. */
const FAKES: Record<string, string> = {
  swapon: 'echo "swapon $*" >> "$FAKE_LOG"; if [[ "$*" == *--show* ]]; then cat "$FAKE_SWAPS" 2>/dev/null; else echo "$1" >> "$FAKE_SWAPS"; fi',
  fallocate: 'echo "fallocate $*" >> "$FAKE_LOG"; touch "${@: -1}"',
  mkswap: 'echo "mkswap $*" >> "$FAKE_LOG"',
  getent: 'exit "${FAKE_DNS:-2}"',
  certbot: 'echo "certbot $*" >> "$FAKE_LOG"; mkdir -p "$EHW_ETC/letsencrypt/live/new.emiratehub.ae"; touch "$EHW_ETC/letsencrypt/live/new.emiratehub.ae/fullchain.pem"',
  nginx: 'echo "nginx $*" >> "$FAKE_LOG"; exit "${FAKE_NGINX_T:-0}"',
  systemctl: 'echo "systemctl $*" >> "$FAKE_LOG"',
  pm2: 'echo "pm2 $*" >> "$FAKE_LOG"; [ "$1" = install ] && mkdir -p "$HOME/.pm2/modules/$2"; exit 0',
  curl: 'echo "curl $*" >> "$FAKE_LOG"; exit 1',
}
const KEY = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOnlyForTestsOnlyForTestsOnlyForTests1234 github-deploy'
const COPY_KEY = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAICopyKeyForTestsCopyKeyForTestsCopyKey12 github-build'

const server = async ({ node = false } = {}) => {
  const root = await mkdtemp(path.join(tmpdir(), 'setup-'))
  made.push(root)
  const bin = path.join(root, 'bin')
  await mkdir(bin)
  for (const [name, body] of Object.entries(FAKES)) {
    await writeFile(path.join(bin, name), `#!/usr/bin/env bash\n${body}\n`)
    await chmod(path.join(bin, name), 0o755)
  }
  const home = path.join(root, 'home')
  const etc = path.join(root, 'etc')
  for (const dir of [home, path.join(etc, 'nginx/conf.d'), path.join(etc, 'nginx/sites-available'), path.join(etc, 'nginx/sites-enabled')]) await mkdir(dir, { recursive: true })
  await writeFile(path.join(etc, 'fstab'), '')
  const nodeDir = path.join(home, '.local/node-24')
  if (node) {
    await mkdir(path.join(nodeDir, 'bin'), { recursive: true })
    await writeFile(path.join(nodeDir, 'bin/node'), '#!/usr/bin/env bash\necho v24.11.0\n')
    await chmod(path.join(nodeDir, 'bin/node'), 0o755)
  }
  const ehw = path.join(home, 'emirate-hub-web')
  const log = path.join(root, 'calls.log')
  const run = (args: string[], extra: Record<string, string> = {}) => {
    const env = {
      ...process.env, PATH: `${bin}:${process.env.PATH}`, HOME: home, EHW_HOME: ehw, EHW_ETC: etc, EHW_SUDO: '',
      EHW_SWAPFILE: path.join(root, 'swapfile'), EHW_NODE_DIR: nodeDir, EHW_SSH_DIR: path.join(home, '.ssh'),
      FAKE_LOG: log, FAKE_SWAPS: path.join(root, 'swaps'), ...extra,
    }
    const result = spawnSync('bash', [path.join(SCRIPTS, 'setup.sh'), ...args], { env, encoding: 'utf8' })
    return { code: result.status, out: `${result.stdout}${result.stderr}` }
  }
  const files = async (dir = root): Promise<string[]> =>
    (await readdir(dir, { recursive: true })).filter((name) => !name.startsWith('calls.log')).sort()
  const calls = async () => (existsSync(log) ? await readFile(log, 'utf8') : '')
  return { root, home, etc, ehw, run, files, calls }
}

it('REQ-061 (#221): setup.sh without --yes changes nothing and lists each missing piece', async () => {
  const s = await server()
  const before = await s.files()
  const { code, out } = s.run([])
  expect(code).toBe(1)
  expect(await s.files()).toEqual(before)
  expect((await s.calls()).replace(/swapon --show\S*.*\n/g, '')).toBe('')
  for (const piece of ['folders in', 'deploy scripts', 'settings file', 'Node 24', '2 GB swap', 'nginx upstream', 'nginx site new.emiratehub.ae', 'pm2 log rotation'])
    expect(out).toMatch(new RegExp(`missing +${piece}`))
  for (const piece of ['preview password', 'DNS: new.emiratehub.ae', 'GitHub deploy key', 'GitHub build key']) expect(out).toMatch(new RegExp(`owner +${piece}`))
  expect(out).toMatch(/Checking only; nothing is changed/)
})

it('REQ-061 (#221): setup.sh --yes adds each piece, keeps the settings private, and is safe to run twice', async () => {
  const s = await server({ node: true })
  const extra = { FAKE_DNS: '0', EHW_PREVIEW_PASSWORD: 'only for tests', EHW_DEPLOY_PUBKEY: KEY, EHW_COPY_PUBKEY: COPY_KEY }
  const first = s.run(['--yes'], extra)
  expect(first.out).not.toMatch(/missing/)
  expect(first.out).toMatch(/owner +settings to fill in, in .*: DATABASE_URL PAYLOAD_SECRET REFRESH_SECRET$/m)
  expect(first.code).toBe(1)

  for (const name of ['lib.sh', 'deploy.sh', 'rollback.sh', 'gate.sh'])
    expect(await readFile(path.join(s.ehw, 'bin', name), 'utf8')).toBe(await readFile(path.join(SCRIPTS, name), 'utf8'))
  expect(((await stat(path.join(s.ehw, 'shared/.env'))).mode & 0o777).toString(8)).toBe('600')
  expect(((await stat(path.join(s.ehw, 'shared'))).mode & 0o777).toString(8)).toBe('700')
  expect(await readFile(path.join(s.etc, 'nginx/conf.d/ehw-upstream.conf'), 'utf8')).toBe('upstream ehw_upstream { server 127.0.0.1:3010; }\n')
  expect(await readFile(path.join(s.etc, 'nginx/ehw-preview.htpasswd'), 'utf8')).toMatch(/^preview:\$apr1\$/)
  expect(await readFile(path.join(s.etc, 'nginx/sites-available/new.emiratehub.ae'), 'utf8')).toBe(await readFile(path.join(SCRIPTS, 'nginx-new-site.conf'), 'utf8'))
  expect((await lstat(path.join(s.etc, 'nginx/sites-enabled/new.emiratehub.ae'))).isSymbolicLink()).toBe(true)
  expect(await readFile(path.join(s.etc, 'fstab'), 'utf8')).toMatch(/swapfile none swap sw 0 0/)
  const calls = await s.calls()
  expect(calls).toMatch(/certbot certonly --nginx .*--cert-name new\.emiratehub\.ae -d new\.emiratehub\.ae/)
  expect(calls).toMatch(/nginx -t[\s\S]*systemctl reload nginx/)
  expect(calls).toMatch(/pm2 set pm2-logrotate:max_size 10M/)
  expect(calls).not.toMatch(/curl/)

  // The owner fills in the settings; a second run changes nothing and finds everything.
  await writeFile(path.join(s.ehw, 'shared/.env'), 'DATABASE_URL=mongodb+srv://u:p@h.example/db\nPAYLOAD_SECRET=x\nREFRESH_SECRET=y\nSITE_URL=https://new.emiratehub.ae\n')
  const second = s.run(['--yes'], extra)
  expect(second.code).toBe(0)
  expect(second.out).not.toMatch(/^ +added/m)
  expect(second.out).toMatch(/Everything is in place/)
  const keys = (await readFile(path.join(s.home, '.ssh/authorized_keys'), 'utf8')).trim().split('\n')
  expect(keys).toEqual([`command="${s.ehw}/bin/gate.sh",restrict ${KEY}`, `command="${s.ehw}/bin/gate.sh --copy-only",restrict ${COPY_KEY}`])
  // Without the keys given again, a check still finds both.
  expect(s.run([]).out).toMatch(/ok +GitHub deploy key[\s\S]*ok +GitHub build key/)
  expect(await readFile(path.join(s.ehw, 'shared/.env'), 'utf8')).toMatch(/^DATABASE_URL=mongodb\+srv/)
})

it('REQ-061 (#221): if nginx refuses the new site, it is switched off again', async () => {
  const s = await server({ node: true })
  const { code, out } = s.run(['--yes'], { FAKE_DNS: '0', EHW_PREVIEW_PASSWORD: 'only for tests', FAKE_NGINX_T: '1' })
  expect(code).not.toBe(0)
  expect(out).toMatch(/switched off again/)
  expect(existsSync(path.join(s.etc, 'nginx/sites-enabled/new.emiratehub.ae'))).toBe(false)
  expect(await s.calls()).not.toMatch(/systemctl reload/)
})

it('REQ-061 (#221): a deploy key that is not one ssh-ed25519 key is refused', async () => {
  const s = await server({ node: true })
  const { code } = s.run(['--yes'], { EHW_DEPLOY_PUBKEY: `${KEY}\nssh-rsa AAAA other` })
  expect(code).not.toBe(0)
  expect(existsSync(path.join(s.home, '.ssh/authorized_keys'))).toBe(false)
})

/** gate.sh in its bin folder, beside a stand-in deploy.sh and rollback.sh that log their call. */
const gate = async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'gate-'))
  made.push(root)
  const ehw = path.join(root, 'ehw')
  const bin = path.join(ehw, 'bin')
  await mkdir(bin, { recursive: true })
  await mkdir(path.join(ehw, 'shared/content-copy'), { recursive: true })
  await writeFile(path.join(ehw, 'shared/content-copy/home.json'), '{}')
  await copyFile(path.join(SCRIPTS, 'gate.sh'), path.join(bin, 'gate.sh'))
  for (const name of ['deploy.sh', 'rollback.sh']) {
    await writeFile(path.join(bin, name), `#!/usr/bin/env bash\necho "${name} $*" >> "${root}/calls.log"\nexit "\${FAKE_EXIT:-0}"\n`)
    await chmod(path.join(bin, name), 0o755)
  }
  const run = (command: string, input = '', extra: Record<string, string> = {}, args: string[] = []) => {
    const result = spawnSync('bash', [path.join(bin, 'gate.sh'), ...args], { env: { ...process.env, EHW_HOME: ehw, SSH_ORIGINAL_COMMAND: command, ...extra }, input })
    return { code: result.status, out: result.stdout, err: result.stderr.toString() }
  }
  const calls = async () => (existsSync(path.join(root, 'calls.log')) ? await readFile(path.join(root, 'calls.log'), 'utf8') : '')
  return { ehw, run, calls }
}

it('REQ-060 (#221, P9): the deploy key runs only copy, receive, deploy and rollback, with a release version', async () => {
  const g = await gate()
  for (const command of ['', 'bash', 'rm -rf /', 'copy ../..', 'receive latest', 'receive ../../x', 'deploy v2026.12.22-1; id', 'deploy v2026.12.22-1 extra', 'rollback v1'])
    expect(g.run(command).code, command).not.toBe(0)
  expect(await g.calls()).toBe('')
})

it("REQ-060 (#221, #224): the build's key may only fetch the copy", async () => {
  const g = await gate()
  expect(g.run('copy', '', {}, ['--copy-only']).code).toBe(0)
  for (const command of ['receive v2026.12.22-1', 'deploy v2026.12.22-1', 'rollback']) {
    const { code, err } = g.run(command, 'x', {}, ['--copy-only'])
    expect(code, command).toBe(1)
    expect(err).toMatch(/may only fetch the copy/)
  }
  expect(await g.calls()).toBe('')
  expect(existsSync(path.join(g.ehw, 'incoming'))).toBe(false)
})

it('REQ-060 (#221, Q96): copy sends the saved copy as a tar.gz', async () => {
  const g = await gate()
  const { code, out } = g.run('copy')
  expect(code).toBe(0)
  const listed = spawnSync('tar', ['-tzf', '-'], { input: out, encoding: 'utf8' }).stdout
  expect(listed).toMatch(/\.\/home\.json/)
})

it('REQ-060 (#221): receive keeps the package, deploy runs deploy.sh with it, passes on its exit code and removes it', async () => {
  const g = await gate()
  expect(g.run('deploy v2026.12.22-1').code).toBe(1)
  expect(g.run('receive v2026.12.22-1', 'package bytes').code).toBe(0)
  const pkg = path.join(g.ehw, 'incoming/release-v2026.12.22-1.tar.gz')
  expect(await readFile(pkg, 'utf8')).toBe('package bytes')
  expect(g.run('deploy v2026.12.22-1', '', { FAKE_EXIT: '2' }).code).toBe(2)
  expect(await g.calls()).toBe(`deploy.sh ${pkg}\n`)
  expect(existsSync(pkg)).toBe(false)
  expect(g.run('rollback').code).toBe(0)
  expect(await g.calls()).toMatch(/rollback\.sh \n$/)
})
