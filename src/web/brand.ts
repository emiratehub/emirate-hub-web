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

type Shade = 'primaryOnLight' | 'primaryOnDark' | 'primaryOnGlass'

/** REQ-012: the colours as CSS settings for the whole page. A broken value keeps its default. */
export const brandStyle = (brand: Brand | null | undefined): Record<`--brand-${BrandName | Shade}`, string> => {
  const style = Object.fromEntries(
    (Object.keys(BRAND_DEFAULTS) as BrandName[]).map((name) => [`--brand-${name}`, colour(brand, name)]),
  ) as Record<`--brand-${BrandName | Shade}`, string>
  return { ...style, ...smallTextShades(brand) }
}

/** `share` of `b` mixed into `a`, as CSS `color-mix(in srgb, …)` would. */
const mix = (a: string, b: string, share: number) =>
  '#' +
  [1, 3, 5]
    .map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - share) + parseInt(b.slice(i, i + 2), 16) * share))
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')

/** The least change towards `towards` that makes `text` reach 4.5:1 on every background. */
const readable = (text: string, towards: string, backgrounds: string[]) => {
  for (let share = 0; share < 1; share += 0.01) {
    const shade = mix(text, towards, share)
    if (backgrounds.every((back) => contrast(shade, back) >= 4.5)) return shade
  }
  return towards
}

/**
 * ADR-0026 W14 (#104): small red text gets its own shade that reaches 4.5:1, worked out from the brand
 * red, so a new brand red stays readable. Buttons, backgrounds and large headings keep the brand red.
 * Backgrounds include the pale and dark tints the pages make from the brand red, and the see-through
 * header over a picture, which comes out about 15% darker than its colour.
 */
const smallTextShades = (brand: Brand | null | undefined): Record<`--brand-${Shade}`, string> => {
  const [primary, white, dark, lines] = (['primary', 'white', 'darkBackground', 'lines'] as const).map((n) => colour(brand, n))
  const light = [white, lines, colour(brand, 'warmBackground'), colour(brand, 'coolBackground'), ...[0.1, 0.15, 0.2].map((s) => mix(white, primary, s))]
  const onDark = [dark, ...[0.1, 0.2, 0.3, 0.35].map((s) => mix(dark, primary, s))]
  return {
    '--brand-primaryOnLight': readable(primary, '#000000', light),
    '--brand-primaryOnDark': readable(primary, '#ffffff', onDark),
    '--brand-primaryOnGlass': readable(primary, '#000000', [mix(lines, '#000000', 0.15)]),
  }
}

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
