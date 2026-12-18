import type { Brand, CompanyDetail, HeaderFooter, LegalPage, Media, Service , SiteText } from '../../payload-types'

export type SiteLink = { name: string; href: string }
/** REQ-072: one of a picture's smaller WebP copies. */
export type PictureSize = { width: number; url: string }
export type Picture = {
  url: string
  alt: string
  width: number
  height: number
  /** Smaller copies, smallest first. */
  sizes: PictureSize[]
  /** The focus point, in percent from the top left (Q26). */
  focal: { x: number; y: number }
  /** Optional pictures for phones (up to 767 px) and tablets (768 to 1023 px), Q22 and Q23. */
  phone?: Picture | null
  tablet?: Picture | null
}

/** What the header and footer show, made from Company details and Header and footer. */
export type SiteData = {
  logo: Picture | null
  footerLogo: Picture | null
  menu: SiteLink[]
  buttonText: string
  footerText: string
  quickLinks: SiteLink[]
  footerServices: SiteLink[]
  legal: SiteLink[]
  copyright: string
  /** The year when the page was made; the footer swaps in the visitor's own (#174). */
  year: number
  phone: string
  phoneHref: string
  whatsappUrl: string
  email: string
  address: { firstLine: string; secondLine: string }
  mapLink: string
  hours: { days: string; text: string; closed?: boolean }[]
  social: { platform: string; url: string }[]
}

const address = (filename: string) => `/pictures/${encodeURIComponent(filename)}`

type Screens = { phone?: string | Media | null; tablet?: string | Media | null }

/**
 * A picture with its own address (REQ-069), its smaller copies and focus point (REQ-072), or null if it
 * isn't there (not loaded, or binned). Phone and tablet pictures use the main alt text unless they have
 * their own (Q27).
 */
export const pictureOf = (value: string | Media | null | undefined, screens: Screens = {}): Picture | null => {
  if (!value || typeof value !== 'object' || !value.filename) return null
  const sizes = Object.entries(value.sizes ?? {})
    .filter(([name]) => /^w\d+$/.test(name))
    .flatMap(([, size]) => (size?.filename && size.width ? [{ width: size.width, url: address(size.filename) }] : []))
    .sort((a, b) => a.width - b.width)
  const picture: Picture = {
    url: address(value.filename),
    alt: value.alt ?? '',
    width: value.width ?? 0,
    height: value.height ?? 0,
    sizes,
    focal: { x: value.focalX ?? 50, y: value.focalY ?? 50 },
  }
  const other = (screen: string | Media | null | undefined) => {
    const found = pictureOf(screen)
    return found && { ...found, alt: found.alt.trim() || picture.alt }
  }
  if ('phone' in screens) picture.phone = other(screens.phone)
  if ('tablet' in screens) picture.tablet = other(screens.tablet)
  return picture
}

/** A picture place with its phone and tablet pictures beside it: `<name>`, `<name>Phone`, `<name>Tablet` (REQ-072). */
export const screensOf = (doc: object | null | undefined, name: string): Picture | null => {
  const fields = (doc ?? {}) as Record<string, string | Media | null | undefined>
  return pictureOf(fields[name], { phone: fields[`${name}Phone`] ?? null, tablet: fields[`${name}Tablet`] ?? null })
}

/** #174 (ADR-0029 Q59): "©" and the year are added to the typed line, so the year never goes out of date. */
export const copyrightLine = (text: string, year: number) => [`© ${year}`, text.trim()].filter(Boolean).join(' ')

const joined = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(', ')

/**
 * REQ-015: null when either settings page was never saved, so nothing old is shown in its place.
 * ADR-0021 C5: links to the blog are left out while it has no published post.
 */
export const siteData = (
  {
    company,
    headerFooter,
    siteText = null,
    brand = null,
  }: { company: CompanyDetail | null; headerFooter: HeaderFooter | null; siteText?: SiteText | null; brand?: Brand | null },
  { legalPages, hasPosts }: { legalPages: Pick<LegalPage, 'title' | 'webName'>[]; hasPosts: boolean },
): SiteData | null => {
  if (!company || !headerFooter) return null
  const links = (list: { label: string; page: string }[] | null | undefined) =>
    (list ?? []).filter((link) => hasPosts || !link.page.startsWith('/blog')).map((link) => ({ name: link.label, href: link.page }))
  const services = (headerFooter.footerServices ?? []).filter(
    (service): service is Service => typeof service === 'object' && service !== null,
  )
  return {
    logo: screensOf(brand, 'logo'),
    // #174 (ADR-0029 Q62): both logos live on Brand.
    footerLogo: screensOf(brand, 'footerLogo'),
    menu: links(headerFooter.menu),
    buttonText: headerFooter.buttonText,
    footerText: headerFooter.footerText,
    // #174 (ADR-0029 Q63): the menu's links unless the footer has its own.
    quickLinks: links(headerFooter.sameAsMenu === true ? headerFooter.menu : headerFooter.quickLinks),
    footerServices: services.map((service) => ({ name: service.title, href: `/services/${service.webName}` })),
    legal: legalPages.map((page) => ({ name: page.title, href: `/${page.webName}` })),
    copyright: headerFooter.copyright,
    year: new Date().getFullYear(),
    phone: company.phone,
    phoneHref: `tel:${company.phone.replace(/[^\d+]/g, '')}`,
    whatsappUrl: `https://wa.me/${company.whatsapp.replace(/\D/g, '')}`,
    email: company.email,
    address: {
      firstLine: joined(company.address?.unit, company.address?.building),
      secondLine: joined(company.address?.area, company.address?.country),
    },
    mapLink: company.mapLink,
    hours: company.hours.map((line) =>
      line.closed ? { days: line.days, text: siteText?.footer.closed ?? '', closed: true } : { days: line.days, text: `${line.opens} – ${line.closes}` },
    ),
    social: (company.social ?? []).map((account) => ({ platform: account.platform, url: account.link })),
  }
}
