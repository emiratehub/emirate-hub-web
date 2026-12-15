import type { Media } from '../../payload-types'
import { pictureOf } from './site'

/** A linked item that this reader may see. Unpublished ones arrive as a bare ID. */
export const loaded = <T extends object>(value: string | T | null | undefined): value is T => typeof value === 'object' && value !== null
/** A picture's address, or '' when there is none. */
export const url = (value: string | Media | null | undefined) => pictureOf(value)?.url ?? ''
/** A box that only has to be filled in while its section is shown. */
export const text = (value: string | null | undefined) => value ?? ''
/** A section that is switched on. */
export const shown = <T extends { shown?: boolean | null }>(part: T | null | undefined): part is T => Boolean(part && part.shown !== false)
