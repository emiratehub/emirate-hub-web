import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, expect, it } from 'vitest'

import { checkCopy } from '../../../src/release/check-copy'
import { parts } from '../../../src/web/parts'

const made: string[] = []
afterEach(async () => Promise.all(made.splice(0).map((dir) => rm(dir, { recursive: true, force: true }))))

/** A saved copy with every part, a home page and two services, as the live site writes it. */
const copy = async (change: (dir: string) => Promise<void> = async () => {}) => {
  const dir = await mkdtemp(path.join(tmpdir(), 'copy-'))
  made.push(dir)
  for (const name of [...Object.keys(parts), 'pictures']) await writeFile(path.join(dir, `${name}.json`), '[]')
  await writeFile(path.join(dir, 'home.json'), JSON.stringify({ globalType: 'home', hero: {} }))
  await writeFile(path.join(dir, 'services.json'), JSON.stringify([{ webName: 'banking' }, { webName: 'visa-services' }]))
  await change(dir)
  return dir
}

it('REQ-060 (#220, Q96): a whole copy with a home page and services is accepted', async () => {
  expect(await checkCopy(await copy())).toEqual({ ok: true })
})

it('REQ-060 (#220, Q96): a missing folder, a missing part, no home page or no services is refused, naming the reason', async () => {
  expect(await checkCopy(path.join(tmpdir(), 'no-such-copy-folder'))).toEqual({ ok: false, reason: expect.stringMatching(/missing/i) })
  expect(await checkCopy(await copy((dir) => rm(path.join(dir, 'settings.json'))))).toEqual({ ok: false, reason: expect.stringMatching(/missing/i) })
  expect(await checkCopy(await copy((dir) => writeFile(path.join(dir, 'home.json'), 'null')))).toEqual({ ok: false, reason: expect.stringMatching(/home page/i) })
  expect(await checkCopy(await copy((dir) => writeFile(path.join(dir, 'services.json'), '[]')))).toEqual({ ok: false, reason: expect.stringMatching(/services/i) })
})

it('REQ-060 (#220, Q96): a copy the site marked as failed is refused, because it may be older than the database', async () => {
  const dir = await copy((d) => writeFile(path.join(d, '.copy-failed'), new Date().toISOString()))
  expect(await checkCopy(dir)).toEqual({ ok: false, reason: expect.stringMatching(/failed/i) })
})

it('REQ-060 (#220, Q96): an unreadable part is refused', async () => {
  const dir = await copy((d) => writeFile(path.join(d, 'home.json'), '{ not json'))
  expect(await checkCopy(dir)).toEqual({ ok: false, reason: expect.stringMatching(/home/i) })
  await mkdir(dir, { recursive: true })
})
