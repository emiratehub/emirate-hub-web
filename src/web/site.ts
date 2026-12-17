import type { CompanyDetail, HeaderFooter, LegalPage, Media, Service } from '../../payload-types'

export type SiteLink = { name: string; href: string }
export type Picture = { url: string; alt: string; width: number; height: number }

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
  phone: string
  phoneHref: string
  whatsappUrl: string
  email: string
  address: { firstLine: string; secondLine: string }
  mapLink: string
  hours: { days: string; text: string; closed?: boolean }[]
  social: { platform: string; url: string }[]
}

/** A picture with its own address (REQ-069), or null if it isn't there (not loaded, or binned). */
export const pictureOf = (value: string | Media | null | undefined): Picture | null =>
  value && typeof value === 'object' && value.filename
    ? { url: `/pictures/${encodeURIComponent(value.filename)}`, alt: value.alt ?? '', width: value.width ?? 0, height: value.height ?? 0 }
    : null

const joined = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(', ')

/**
 * REQ-015: null when either settings page was never saved, so nothing old is shown in its place.
 * ADR-0021 C5: links to the blog are left out while it has no published post.
 */
export const siteData = (
  { company, headerFooter }: { company: CompanyDetail | null; headerFooter: HeaderFooter | null },
  { legalPages, hasPosts }: { legalPages: Pick<LegalPage, 'title' | 'webName'>[]; hasPosts: boolean },
): SiteData | null => {
  if (!company || !headerFooter) return null
  const links = (list: { label: string; page: string }[] | null | undefined) =>
    (list ?? []).filter((link) => hasPosts || !link.page.startsWith('/blog')).map((link) => ({ name: link.label, href: link.page }))
  const services = (headerFooter.footerServices ?? []).filter(
    (service): service is Service => typeof service === 'object' && service !== null,
  )
  return {
    logo: pictureOf(headerFooter.logo),
    footerLogo: pictureOf(headerFooter.footerLogo),
    menu: links(headerFooter.menu),
    buttonText: headerFooter.buttonText,
    footerText: headerFooter.footerText,
    quickLinks: links(headerFooter.quickLinks),
    footerServices: services.map((service) => ({ name: service.title, href: `/services/${service.webName}` })),
    legal: legalPages.map((page) => ({ name: page.title, href: `/${page.webName}` })),
    copyright: headerFooter.copyright,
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
      line.closed ? { days: line.days, text: 'Closed', closed: true } : { days: line.days, text: `${line.opens} – ${line.closes}` },
    ),
    social: (company.social ?? []).map((account) => ({ platform: account.platform, url: account.link })),
  }
}
