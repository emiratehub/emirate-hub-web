import { expect, it } from 'vitest'

import type { Media } from '../../../payload-types'
import { pictureSources } from '../../../src/web/picture-sources'
import { pictureOf, screensOf } from '../../../src/web/site'

const media = (name: string, width: number, extra: Partial<Media> = {}): Media =>
  ({
    id: name,
    alt: `${name} alt`,
    filename: `${name}.jpg`,
    width,
    height: width / 2,
    focalX: 30,
    focalY: 70,
    sizes: {
      thumbnail: { filename: `${name}-300.jpg`, width: 300 },
      w480: { filename: `${name}-480.webp`, width: 480 },
      w768: { filename: `${name}-768.webp`, width: 768 },
      w1280: { filename: null, width: null },
    },
    ...extra,
  }) as Media

it('REQ-072: a picture carries its WebP sizes, smallest first, and its focus point', () => {
  expect(pictureOf(media('hero', 1000))).toMatchObject({
    url: '/pictures/hero.jpg',
    sizes: [
      { width: 480, url: '/pictures/hero-480.webp' },
      { width: 768, url: '/pictures/hero-768.webp' },
    ],
    focal: { x: 30, y: 70 },
  })
})

it('REQ-072: phone and tablet pictures come from the fields beside the main one', () => {
  const doc = { image: media('main', 1000), imagePhone: media('phone', 600), imageTablet: null }
  const picture = screensOf(doc, 'image')
  expect(picture?.url).toBe('/pictures/main.jpg')
  expect(picture?.phone?.url).toBe('/pictures/phone.jpg')
  expect(picture?.tablet).toBeNull()
})

it('REQ-072: phone and tablet alt text fall back to the main alt', () => {
  const doc = { image: media('main', 1000), imagePhone: media('phone', 600, { alt: '' }), imageTablet: media('tab', 900) }
  const picture = screensOf(doc, 'image')
  expect(picture?.phone?.alt).toBe('main alt')
  expect(picture?.tablet?.alt).toBe('tab alt')
})

it('REQ-072: without a main picture there is nothing to show, even with a phone picture', () => {
  expect(screensOf({ image: null, imagePhone: media('phone', 600) }, 'image')).toBeNull()
})

it('REQ-072: each screen gets its own picture, at the widths the browser may pick from', () => {
  const main = pictureOf(media('main', 1000), { phone: media('phone', 600), tablet: media('tab', 900) })
  expect(main).not.toBeNull()
  const out = pictureSources(main!)
  expect(out.sources).toEqual([
    { media: '(max-width: 767px)', srcSet: '/pictures/phone-480.webp 480w, /pictures/phone.jpg 600w' },
    { media: '(max-width: 1023px)', srcSet: '/pictures/tab-480.webp 480w, /pictures/tab-768.webp 768w, /pictures/tab.jpg 900w' },
  ])
  expect(out.srcSet).toBe('/pictures/main-480.webp 480w, /pictures/main-768.webp 768w, /pictures/main.jpg 1000w')
  expect(out.src).toBe('/pictures/main.jpg')
  expect(out.objectPosition).toBe('30% 70%')
})

it('REQ-072: with no phone or tablet picture, every screen picks from the main one', () => {
  expect(pictureSources(pictureOf(media('main', 1000))!).sources).toEqual([])
})

it('REQ-072: a focus point left in the middle keeps the page\'s own crop', () => {
  expect(pictureSources(pictureOf(media('main', 1000, { focalX: 50, focalY: 50 }))!).objectPosition).toBeUndefined()
})
