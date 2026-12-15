import type { Manifest, SanityDoc } from './snapshot'

/** A saved copy of Sanity, as the import reads it. */
export type Copy = { folder: string; docs: SanityDoc[]; manifest: Manifest }

/** Sanity items of one type. */
export const ofType = <T>(copy: Copy, type: string) => copy.docs.filter((doc) => doc._type === type) as (SanityDoc & T)[]

/** The one item of a page type, such as `emirateHomeHero`. */
export const page = <T>(copy: Copy, type: string) => ofType<T>(copy, type)[0]

/** The Sanity picture ID inside an image field. */
export const pictureId = (image: unknown) => {
  const ref = (image as { asset?: { _ref?: unknown } } | undefined)?.asset?._ref
  return typeof ref === 'string' ? ref : undefined
}

/** Sanity's web-name field holds `{ current }`. */
export const webNameOf = (slug: unknown) =>
  typeof slug === 'string' ? slug.trim() : String((slug as { current?: string } | undefined)?.current ?? '').trim()

/** Sanity counts from 0 or writes "01". Payload positions start at 1. */
export const positionOf = (value: unknown, fallback: number) => {
  const number = typeof value === 'number' ? value : Number.parseInt(String(value), 10)
  return Number.isFinite(number) && number > 0 ? number : fallback
}
