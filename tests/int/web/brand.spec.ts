import { describe, expect, it } from 'vitest'

import { BRAND_DEFAULTS, brandStyle, contrast, contrastWarnings } from '../../../src/web/brand'

it('REQ-012: every brand colour becomes a page-wide colour setting', () => {
  const style = brandStyle({ ...BRAND_DEFAULTS, primary: '#123456' })
  expect(style['--brand-primary']).toBe('#123456')
  expect(Object.keys(style)).toHaveLength(13)
})

it('REQ-012: a missing or broken colour keeps the default, so the page never loses its colours', () => {
  expect(brandStyle(null)['--brand-text']).toBe(BRAND_DEFAULTS.text)
  expect(brandStyle({ text: 'red; background: url(x)' })['--brand-text']).toBe(BRAND_DEFAULTS.text)
})

it('REQ-012: today\'s colours give no warning', () => {
  expect(contrastWarnings(BRAND_DEFAULTS)).toEqual([])
})

it('REQ-012: pale text on white is named in a warning, with its ratio', () => {
  const warnings = contrastWarnings({ ...BRAND_DEFAULTS, quietText: '#BBBBBB' })
  expect(warnings).toContainEqual(expect.stringMatching(/^Quiet text on White: 1\.\d+:1, needs 4\.5:1/))
})

it('REQ-012: brand red on the dark background needs only 3:1, because it colours headings there (ADR-0026 W12)', () => {
  expect(contrastWarnings({ ...BRAND_DEFAULTS, primary: '#E02126' })).toEqual([])
  expect(contrastWarnings({ ...BRAND_DEFAULTS, primary: '#550000' })).toContainEqual(expect.stringMatching(/^Brand red on Dark background: .*needs 3:1/))
})

it('REQ-012: the Brand page shows the warnings above the colours', async () => {
  const { brand } = await import('../../../src/cms/globals/Brand')
  expect(brand.fields[0]).toMatchObject({
    type: 'ui',
    admin: { components: { Field: '/src/cms/fields/contrast-warning#ContrastWarning' } },
  })
})

describe('REQ-064: small red text gets its own shade that is easy to read (ADR-0026 W14)', () => {
  const mix = (a: string, b: string, share: number) =>
    '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - share) + parseInt(b.slice(i, i + 2), 16) * share).toString(16).padStart(2, '0')).join('')
  for (const primary of ['#E02126', '#FF8800', '#2563EB', '#7A0F12']) {
    it(`brand red ${primary}`, () => {
      const style = brandStyle({ primary }) as Record<string, string>
      const light = ['#FFFFFF', '#FAF9F6', '#F8F6FB', '#E2E8F0', ...[0.1, 0.15, 0.2].map((s) => mix('#ffffff', primary, s))]
      const dark = ['#000000', ...[0.1, 0.2, 0.3, 0.35].map((s) => mix('#000000', primary, s))]
      for (const back of light) expect(contrast(style['--brand-primaryOnLight'], back), `on ${back}`).toBeGreaterThanOrEqual(4.5)
      for (const back of dark) expect(contrast(style['--brand-primaryOnDark'], back), `on ${back}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(style['--brand-primaryOnGlass'], mix('#E2E8F0', '#000000', 0.15))).toBeGreaterThanOrEqual(4.5)
    })
  }
  it('today\'s red changes only a little on light backgrounds', () => {
    expect((brandStyle({}) as Record<string, string>)['--brand-primaryOnLight']).toBe('#be1c20')
  })
})
