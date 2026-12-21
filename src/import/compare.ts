import { FIELDS } from './fields'
import { copyrightText, noSpaceBeforeMark } from './pages'
import type { SanityDoc } from './snapshot'

/**
 * ADR-0025: after an import, finds Sanity text that isn't anywhere in Payload, so nothing is lost
 * without anyone noticing. Only fields the map copies are checked, and only text, because numbers,
 * switches and links change form on the way.
 */

const textsIn = (value: unknown, path: string, out: { path: string; text: string }[]) => {
  if (typeof value === 'string') {
    if (value.trim()) out.push({ path, text: value.trim() })
  } else if (Array.isArray(value)) value.forEach((item) => textsIn(item, `${path}[]`, out))
  else if (value && typeof value === 'object') {
    const { _type } = value as { _type?: string }
    if (_type === 'image' || _type === 'reference' || _type === 'slug') return
    for (const [key, inner] of Object.entries(value)) {
      if (!key.startsWith('_')) textsIn(inner, path ? `${path}.${key}` : key, out)
    }
  }
}

/** Fields the import reshapes on purpose, so their Sanity text isn't found as it was. */
export const RESHAPED: Record<string, string> = {
  'emirateAboutLocation.cards.workingHours.schedule[].hours': 'Split into opens and closes',
  'emirateAboutLocation.mapEmbedUrl': 'Only the place is kept',
  'emirateFooter.coreServices[].href': 'Picked services instead of links',
  'emirateGlobalSeo.socialLinks[].platform': 'A choice from a list',
  'emirateHomePricing.cards[].price': '"3,999" becomes the number 3999',
  'emirateNavbar.whatsappUrl': 'The link becomes a phone number',
  'emirateBlogSettings.categories[].label': '"All Articles" is a filter, not a category',
}

/** Fields the import tidies on purpose: their text is checked as the import keeps it. */
const TIDIED: Record<string, (text: string) => string> = {
  // #174 (ADR-0029 Q59): the website adds "©" and the year.
  'emirateFooter.copyrightText': copyrightText,
  // #214 (ADR-0029 Q88): no space before "?".
  'emirateHomeFaq.subtitle': noSpaceBeforeMark,
}

/** The copied Sanity texts that appear nowhere in `payloadContent`, such as `emirateHomeHero.subheading`. */
export const missingTexts = (docs: SanityDoc[], payloadContent: unknown[]) => {
  const everything = JSON.stringify(payloadContent)
  const missing: string[] = []
  for (const doc of docs) {
    const rules = FIELDS[doc._type]
    if (!rules || typeof rules.dropped === 'string') continue
    const texts: { path: string; text: string }[] = []
    textsIn(doc, '', texts)
    for (const { path, text: sanityText } of texts) {
      const text = TIDIED[`${doc._type}.${path}`]?.(sanityText) ?? sanityText
      const rule = (rules as Record<string, { to?: string }>)[path]
      if (!rule?.to) continue
      if (`${doc._type}.${path}` in RESHAPED && (path !== 'categories[].label' || text === 'All Articles')) continue
      if (!everything.includes(JSON.stringify(text).slice(1, -1))) missing.push(`${doc._type}.${path}: ${text.slice(0, 60)}`)
    }
  }
  return missing
}
