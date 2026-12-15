/** ADR-0011 and ADR-0024 Q13: the ten brand colours, with the defaults from the Brand page. */
export const BRAND_DEFAULTS = {
  primary: '#E02126',
  heading: '#111827',
  text: '#4B5563',
  quietText: '#6B7280',
  textOnDark: '#D1D5DB',
  white: '#FFFFFF',
  darkBackground: '#000000',
  warmBackground: '#FAF9F6',
  coolBackground: '#F8F6FB',
  lines: '#E2E8F0',
}

export type BrandName = keyof typeof BRAND_DEFAULTS
export type Brand = Partial<Record<BrandName, string | null>>

const LABELS: Record<BrandName, string> = {
  primary: 'Brand red',
  heading: 'Headings',
  text: 'Text',
  quietText: 'Quiet text',
  textOnDark: 'Text on dark backgrounds',
  white: 'White',
  darkBackground: 'Dark background',
  warmBackground: 'Warm light background',
  coolBackground: 'Cool light background',
  lines: 'Lines and borders',
}

const HEX = /^#[0-9a-f]{6}$/i
const colour = (brand: Brand | null | undefined, name: BrandName) => {
  const value = brand?.[name]
  return value && HEX.test(value) ? value : BRAND_DEFAULTS[name]
}

/** REQ-012: the colours as CSS settings for the whole page. A broken value keeps its default. */
export const brandStyle = (brand: Brand | null | undefined): Record<`--brand-${BrandName}`, string> =>
  Object.fromEntries(
    (Object.keys(BRAND_DEFAULTS) as BrandName[]).map((name) => [`--brand-${name}`, colour(brand, name)]),
  ) as Record<`--brand-${BrandName}`, string>

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2.2 contrast ratio between two colours. */
export const contrast = (a: string, b: string) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (light + 0.05) / (dark + 0.05)
}

/** Text colour, background, and the ratio it needs (4.5:1 for text, 3:1 for large headings). */
const PAIRS: [BrandName, BrandName, number][] = [
  ...(['heading', 'text', 'quietText'] as const).flatMap((text) =>
    (['white', 'warmBackground', 'coolBackground'] as const).map((back): [BrandName, BrandName, number] => [text, back, 4.5]),
  ),
  ['textOnDark', 'darkBackground', 4.5],
  ['white', 'primary', 4.5],
  ['primary', 'white', 3],
  ['primary', 'darkBackground', 3], // ADR-0026 W12
]

/** REQ-012: one line for each pair of brand colours that would be hard to read. */
export const contrastWarnings = (brand: Brand | null | undefined) =>
  PAIRS.flatMap(([text, back, needs]) => {
    const ratio = contrast(colour(brand, text), colour(brand, back))
    return ratio >= needs ? [] : [`${LABELS[text]} on ${LABELS[back]}: ${ratio.toFixed(2)}:1, needs ${needs}:1.`]
  })
