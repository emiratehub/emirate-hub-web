import type { Picture } from './site'

/** Q23: the screen widths. Phones up to 767 px, tablets 768 to 1023 px, desktops from 1024 px. */
export const PHONE = '(max-width: 767px)'
export const TABLET = '(max-width: 1023px)'

const srcSetOf = (picture: Picture) =>
  [...picture.sizes.filter((size) => size.width < picture.width), { width: picture.width, url: picture.url }]
    .map((size) => `${size.url} ${size.width}w`)
    .join(', ')

/** REQ-072: what a `<picture>` needs, so each screen loads its own picture at a width it can use. */
export const pictureSources = (picture: Picture) => ({
  sources: [
    ...(picture.phone ? [{ media: PHONE, srcSet: srcSetOf(picture.phone) }] : []),
    ...(picture.tablet ? [{ media: TABLET, srcSet: srcSetOf(picture.tablet) }] : []),
  ],
  srcSet: srcSetOf(picture),
  src: picture.url,
  // In the middle, Payload's default, the component's own crop stays, so nothing changes until an editor moves it.
  objectPosition: picture.focal.x === 50 && picture.focal.y === 50 ? undefined : `${picture.focal.x}% ${picture.focal.y}%`,
})
