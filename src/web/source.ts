/**
 * REQ-067 (ADR-0029 Q2, Q2b, Q9, Q11 to Q11c): where the website reads its content.
 * - `auto` (the default): Payload, and the saved copy if Payload doesn't answer within 3 seconds.
 * - `cms`: Payload only.
 * - `copy`: the saved copy only.
 * - `none`: nothing at all, not even a cache, to test what visitors get with no content.
 */
export type ContentSource = 'auto' | 'cms' | 'copy' | 'none'

const SOURCES: readonly ContentSource[] = ['auto', 'cms', 'copy', 'none']

/** Q9: how long Payload gets before the saved copy is used. */
export const CMS_TIMEOUT_MS = 3000

/** The saved copy has no file for this content. */
export class NoCopyError extends Error {
  constructor(name: string) {
    super(`content source: there is no saved copy of ${name}`)
    this.name = 'NoCopyError'
  }
}

/** Neither source could be read. The website shows its "try again" page (Q10). */
export class NoContentError extends Error {
  constructor(name: string, cause: unknown, tried: 'cms' | 'copy' | 'both' = 'both') {
    // #163: names only what was tried.
    const what = { cms: 'Payload could not', copy: 'the saved copy could not', both: 'neither Payload nor the saved copy could' }[tried]
    super(`content source: ${what} be read for ${name}`, { cause })
    this.name = 'NoContentError'
  }
}

let warnedLive = false

/** The source chosen in `CONTENT_SOURCE`. Q11c: the live site (`SITE_ENV=live`) never runs on `none`. */
export const contentSource = (env: Record<string, string | undefined> = process.env, warn: (message: string) => void = console.warn): ContentSource => {
  const asked = (env.CONTENT_SOURCE ?? '').trim().toLowerCase()
  const source = SOURCES.find((s) => s === asked) ?? 'auto'
  if (source === 'none' && env.SITE_ENV === 'live') {
    if (!warnedLive) warn('content source: none is not allowed on the live site, so auto is used')
    warnedLive = true
    return 'auto'
  }
  return source
}

/**
 * What a page with no content shows. With `none`, the empty layout: header and footer, every section left out
 * (ADR-0029 Q11b, Q53). Otherwise the page was never published, so the normal 404 (REQ-015).
 */
export const whenMissing = (env: Record<string, string | undefined> = process.env, warn?: (message: string) => void) =>
  contentSource(env, warn) === 'none' ? 'empty' : 'not-found'

type Ways<R> = {
  /** Reads Payload, through the cache when there is one. */
  cms: () => Promise<R>
  /** Reads the saved copy. Throws `NoCopyError` when there is none. */
  copy: () => Promise<R>
  /** What `none` returns: `null` for a page, `[]` for a list. */
  empty: R
}

type Options = { source?: ContentSource; timeoutMs?: number; log?: (message: string) => void }

const within = <R>(read: Promise<R>, ms: number) =>
  new Promise<R>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Payload did not answer within ${ms} ms`)), ms)
    read.then(resolve, reject).finally(() => clearTimeout(timer))
  })

/** Reads one piece of content from the chosen source. */
export const readFrom = async <R>(name: string, { cms, copy, empty }: Ways<R>, { source = contentSource(), timeoutMs = CMS_TIMEOUT_MS, log = console.warn }: Options = {}): Promise<R> => {
  if (source === 'none') return empty
  if (source === 'cms') return cms().catch((error: unknown) => Promise.reject(new NoContentError(name, error, 'cms')))
  if (source === 'copy') return copy().catch((error: unknown) => Promise.reject(new NoContentError(name, error, 'copy')))
  try {
    return await within(cms(), timeoutMs)
  } catch {
    log(`content source: Payload did not answer, using the saved copy for ${name}`)
    return copy().catch((error: unknown) => Promise.reject(new NoContentError(name, error)))
  }
}
