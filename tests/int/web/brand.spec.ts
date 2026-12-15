import { expect, it } from 'vitest'

import { BRAND_DEFAULTS, brandStyle, contrastWarnings } from '../../../src/web/brand'

it('REQ-012: every brand colour becomes a page-wide colour setting', () => {
  const style = brandStyle({ ...BRAND_DEFAULTS, primary: '#123456' })
  expect(style['--brand-primary']).toBe('#123456')
  expect(Object.keys(style)).toHaveLength(10)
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
