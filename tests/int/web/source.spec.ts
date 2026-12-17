import { afterEach, expect, it, vi } from 'vitest'

import { CMS_TIMEOUT_MS, contentSource, NoContentError, NoCopyError, readFrom, whenMissing } from '../../../src/web/source'

afterEach(() => {
  vi.useRealTimers()
})

const never = () => new Promise<string>(() => {})
const down = () => Promise.reject(new Error('connect ECONNREFUSED 127.0.0.1:27018'))
const noCopy = () => Promise.reject(new NoCopyError('home'))

it('REQ-067: each CONTENT_SOURCE value is read, and anything else means auto', () => {
  const warn = vi.fn()
  for (const value of ['auto', 'cms', 'copy', 'none'] as const) expect(contentSource({ CONTENT_SOURCE: value }, warn)).toBe(value)
  expect(contentSource({ CONTENT_SOURCE: ' Copy ' }, warn)).toBe('copy')
  expect(contentSource({}, warn)).toBe('auto')
  expect(contentSource({ CONTENT_SOURCE: 'sanity' }, warn)).toBe('auto')
  expect(warn).not.toHaveBeenCalled()
})

it('REQ-067: the live site turns none into auto and logs a warning', () => {
  const warn = vi.fn()
  expect(contentSource({ CONTENT_SOURCE: 'none', SITE_ENV: 'live' }, warn)).toBe('auto')
  expect(contentSource({ CONTENT_SOURCE: 'none', SITE_ENV: 'live' }, warn)).toBe('auto')
  expect(warn).toHaveBeenCalledTimes(1)
  expect(warn.mock.calls[0][0]).toMatch(/none.*live.*auto/i)
  expect(contentSource({ CONTENT_SOURCE: 'copy', SITE_ENV: 'live' }, warn)).toBe('copy')
})

it('REQ-067: none returns empty content and never touches Payload, the cache or the copy', async () => {
  const cms = vi.fn(() => Promise.resolve('from payload'))
  const copy = vi.fn(() => Promise.resolve('from the copy'))
  expect(await readFrom('home', { cms, copy, empty: null }, { source: 'none' })).toBeNull()
  expect(await readFrom<unknown>('services', { cms, copy, empty: [] }, { source: 'none' })).toEqual([])
  expect(cms).not.toHaveBeenCalled()
  expect(copy).not.toHaveBeenCalled()
})

it('REQ-067: cms reads Payload only, and gives an error when Payload is down', async () => {
  const copy = vi.fn(() => Promise.resolve('from the copy'))
  expect(await readFrom('home', { cms: () => Promise.resolve('from payload'), copy, empty: null }, { source: 'cms' })).toBe('from payload')
  await expect(readFrom('home', { cms: down, copy, empty: null }, { source: 'cms' })).rejects.toBeInstanceOf(NoContentError)
  expect(copy).not.toHaveBeenCalled()
})

it('REQ-067: copy reads the saved copy only', async () => {
  const cms = vi.fn(() => Promise.resolve('from payload'))
  expect(await readFrom('home', { cms, copy: () => Promise.resolve('from the copy'), empty: null }, { source: 'copy' })).toBe('from the copy')
  expect(cms).not.toHaveBeenCalled()
})

it('REQ-067: copy with no saved copy gives the try-again page', async () => {
  const log = vi.fn()
  const read = readFrom('home', { cms: () => Promise.resolve('x'), copy: noCopy, empty: null }, { source: 'copy', log })
  await expect(read).rejects.toBeInstanceOf(NoContentError)
  await expect(read).rejects.toThrow(/home/)
})

it('REQ-067: auto reads Payload when it answers', async () => {
  const copy = vi.fn(() => Promise.resolve('from the copy'))
  expect(await readFrom('home', { cms: () => Promise.resolve('from payload'), copy, empty: null }, { source: 'auto' })).toBe('from payload')
  expect(copy).not.toHaveBeenCalled()
})

it('REQ-067: auto waits no more than 3 seconds for Payload, then uses the copy and logs it', async () => {
  vi.useFakeTimers()
  const log = vi.fn()
  let result: string | null = null
  void readFrom('home', { cms: never, copy: () => Promise.resolve('from the copy'), empty: null }, { source: 'auto', log }).then((r) => {
    result = r
  })
  await vi.advanceTimersByTimeAsync(CMS_TIMEOUT_MS - 1)
  expect(result).toBeNull()
  await vi.advanceTimersByTimeAsync(1)
  expect(result).toBe('from the copy')
  expect(CMS_TIMEOUT_MS).toBe(3000)
  expect(log).toHaveBeenCalledWith('content source: Payload did not answer, using the saved copy for home')
})

it('REQ-067: auto with Payload down and no copy gives the try-again page', async () => {
  const log = vi.fn()
  await expect(readFrom('home', { cms: down, copy: noCopy, empty: null }, { source: 'auto', log })).rejects.toBeInstanceOf(NoContentError)
})

it('REQ-067: with none, a page with no content shows the empty layout; otherwise it was never published, so 404', () => {
  expect(whenMissing({ CONTENT_SOURCE: 'none' })).toBe('empty')
  for (const value of ['auto', 'cms', 'copy', ''] as const) expect(whenMissing({ CONTENT_SOURCE: value })).toBe('not-found')
  // The live site never runs on none (Q11c).
  expect(whenMissing({ CONTENT_SOURCE: 'none', SITE_ENV: 'live' }, () => {})).toBe('not-found')
})

it('REQ-067: the error names only the sources that were tried (#163)', async () => {
  const failed = (source: 'cms' | 'copy' | 'auto') =>
    readFrom('home', { cms: down, copy: noCopy, empty: null }, { source, log: () => {} }).catch((error: Error) => error.message)
  expect(await failed('copy')).toBe('content source: the saved copy could not be read for home')
  expect(await failed('cms')).toBe('content source: Payload could not be read for home')
  expect(await failed('auto')).toBe('content source: neither Payload nor the saved copy could be read for home')
})
