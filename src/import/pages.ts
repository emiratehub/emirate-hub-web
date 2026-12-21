import { PAGE_SEO, REDIRECTED } from './code-texts'
import { ABOUT_TEXT, BLOG_WORDS, HOME_TEXT, QUESTION_SEARCH_WORDS, SERVICE_WORDS, SITE_TEXT } from './start-text'
import { type Copy, ofType, page, pictureId, positionOf, webNameOf } from './copy'
import { HERO_OFFER, priceCardOffer } from './lists'
import { pictureRef } from './pictures'
import { type Item, ref } from './run'

/** The website pages and the settings pages (ADR-0025). */

/** Sanity content is checked field by field in `fields.ts`, so it is read loosely here. */
interface Doc {
  readonly [field: string]: Doc | undefined
}

/** A list inside Sanity content, or none. */
const list = (value: unknown) => (Array.isArray(value) ? value : []) as Doc[]

const one = (copy: Copy, type: string): Doc => (page<object>(copy, type) as Doc | undefined) ?? {}
const shown = (doc: Doc) => (doc.active as unknown) !== false
const picture = (image: unknown) => {
  const id = pictureId(image)
  return id ? pictureRef(id) : undefined
}
/** Sanity writes "3,999". */

/** The import source of the service with this web name, following the site's own redirects. */
const serviceRef = (copy: Copy, webName: string) => {
  const name = REDIRECTED[webName] ?? webName
  const main = ofType<Doc>(copy, 'emirateCorporateService').find((s) => webNameOf(s.slug) === name)
  if (main) return ref(`emirateCorporateService:${main._id}`)
  const extra = list(one(copy, 'emirateAdditionalServicesSection').services).find(
    (s) => String(s.id).trim() === name,
  )
  if (extra) return ref(`emirateAdditionalServicesSection:${name}`)
  throw new Error(`No service has the web name "${webName}".`)
}

/** #214 (ADR-0029 Q88): "Questions ? Look here." becomes "Questions? Look here." */
export const noSpaceBeforeMark = (text: string) => text.replace(/\s+([?!.,:;])/g, '$1')

/** #214 (ADR-0029 Q89): Iris Bay Tower's position in OpenStreetMap (way 532828984). The client can change it. */
export const OFFICE_POSITION = { latitude: 25.1859, longitude: 55.2601 }

/** ADR-0025 R2: a question asked twice becomes one, with both answers. */
export const mergeQuestions = (questions: { question: string; answer: string }[]) => {
  const merged = new Map<string, { question: string; answer: string }>()
  for (const { question, answer } of questions) {
    const key = question.trim().toLowerCase()
    const first = merged.get(key)
    if (!first) merged.set(key, { question: question.trim(), answer: answer.trim() })
    else if (!first.answer.includes(answer.trim())) first.answer = `${first.answer}\n\n${answer.trim()}`
  }
  return [...merged.values()]
}

const home = (copy: Copy): Item => {
  const hero = one(copy, 'emirateHomeHero')
  const pricing = one(copy, 'emirateHomePricing')
  const services = one(copy, 'emirateHomeServices')
  const contact = one(copy, 'emirateHomeContact')
  const testimonials = one(copy, 'emirateHomeTestimonials')
  const blog = one(copy, 'emirateHomeBlogSection')
  const faq = one(copy, 'emirateHomeFaq')
  const cards = list(pricing.cards)
  const serviceCards = list(services.services)
  return {
    source: 'page:home',
    global: 'home',
    status: 'published',
    data: {
      hero: {
        swipeHint: HOME_TEXT.swipeHint,
        shown: shown(hero),
        before: hero.heading?.prefix,
        highlight: hero.heading?.highlightedText,
        highlightBold: hero.heading?.highlightedBoldKeyword,
        subheading: hero.subheading,
        text: hero.description,
        images: list(hero.backgroundImages).map(picture),
        buttonText: hero.buttonText,
        service: ref(HERO_OFFER),
      },
      pricing: {
        currency: HOME_TEXT.currency,
        shown: shown(pricing),
        badge: pricing.badge,
        title: pricing.title,
        highlight: pricing.highlightedTitle,
        text: pricing.description,
        // #168: each card's details went onto its offer (lists.ts).
        offers: cards.map((card) => ref(priceCardOffer(String(card._key)))),
        featuresHeading: cards[0]?.featuresHeading,
        buttonText: cards[0]?.buttonText,
      },
      services: {
        dotLabel: HOME_TEXT.dotLabel,
        shown: shown(services),
        badge: services.badge,
        before: services.titlePrefix,
        highlight: services.highlightedTitle,
        after: services.titleSuffix,
        text: services.description,
        services: serviceCards.map((card) => serviceRef(copy, webNameOf(card.slug))),
        cardButtonText: serviceCards[0]?.buttonText,
        buttonText: services.viewAllButtonText,
      },
      contact: {
        shown: shown(contact),
        badge: contact.badge,
        title: contact.titlePrefix,
        highlight: contact.highlightedTitle,
        text: contact.description,
        formTitle: contact.formTitle,
        formText: contact.formDescription,
        picture: picture(contact.advisorImage),
        statusText: contact.advisorStatusText,
        calloutText: contact.advisorCalloutText,
        privacyText: contact.confidentialityText,
        responseText: contact.responseTimeText,
      },
      testimonials: {
        previous: HOME_TEXT.previous,
        next: HOME_TEXT.next,
        shown: shown(testimonials),
        title: testimonials.title,
        text: testimonials.description,
        buttonText: testimonials.buttonText,
      },
      // ADR-0025 R6: off, and no posts picked, until one of the draft posts is published.
      blog: { shown: false, title: blog.title, subtitle: blog.subtitle, posts: [], buttonText: blog.viewAllText },
      faq: {
        shown: shown(faq),
        title: faq.title,
        subtitle: typeof faq.subtitle === 'string' ? noSpaceBeforeMark(faq.subtitle) : faq.subtitle,
        questions: mergeQuestions(list(faq.faqs) as unknown as { question: string; answer: string }[]),
      },
      seo: PAGE_SEO.home,
    },
  }
}

const about = (copy: Copy): Item => {
  const hero = one(copy, 'emirateAboutHero')
  const vision = one(copy, 'emirateAboutVision')
  const location = one(copy, 'emirateAboutLocation')
  const cards = location.cards ?? {}
  return {
    source: 'page:about',
    global: 'about',
    status: 'published',
    data: {
      hero: {
        shown: shown(hero),
        title: hero.title,
        highlight: hero.highlightedTitle,
        text: hero.bottomDescription,
        cardTitle: hero.centerCard?.title,
        cardText: hero.centerCard?.description,
        topLeft: picture(hero.images?.topLeft),
        bottomLeft: picture(hero.images?.bottomLeft),
        topRight: picture(hero.images?.topRight),
        bottomRight: picture(hero.images?.bottomRight),
      },
      vision: {
        shown: shown(vision),
        title: vision.header?.title,
        subtitle: vision.header?.subtitle,
        visionTitle: vision.vision?.title,
        visionText: vision.vision?.description,
        missionTitle: vision.mission?.title,
        missionText: vision.mission?.description,
        first: picture(vision.images?.column1),
        second: picture(vision.images?.column2),
        third: picture(vision.images?.column3),
        fourth: picture(vision.images?.column4),
      },
      location: {
        mapNote: ABOUT_TEXT.mapNote,
        showMap: ABOUT_TEXT.showMap,
        shown: shown(location),
        badge: location.badge,
        title: location.header?.titlePrefix,
        highlight: location.header?.highlight,
        text: location.header?.description,
        buttonText: location.buttonText,
        addressLabel: cards.headOffice?.badge,
        hoursLabel: cards.workingHours?.badge,
        accessLabel: cards.accessibility?.badge,
        accessTitle: cards.accessibility?.title,
        accessText: cards.accessibility?.description,
      },
      seo: PAGE_SEO.about,
    },
  }
}

const servicesPage = (copy: Copy): Item => {
  const hero = one(copy, 'emirateServicesHero')
  const extra = one(copy, 'emirateAdditionalServicesSection')
  const faq = one(copy, 'emirateServicesFaq')
  const banner = one(copy, 'emirateServicesCta')
  const main = ofType<Doc>(copy, 'emirateCorporateService')[0] ?? {}
  const firstExtra = list(extra.services)[0] ?? {}
  const questions = [...list(faq.items)].sort((a, b) => positionOf(a.number, 99) - positionOf(b.number, 99))
  return {
    source: 'page:services-page',
    global: 'services-page',
    status: 'published',
    data: {
      hero: {
        shown: shown(hero),
        title: hero.title,
        highlight: hero.highlightedTitle,
        subheading: hero.subheading,
        text: hero.description,
        buttonText: hero.buttonText,
        picture: picture(hero.backgroundImage),
      },
      words: {
        ...SERVICE_WORDS,
        mainFeaturesHeading: main.featuresHeading,
        mainButtonText: main.buttonText,
        additionalFeaturesHeading: firstExtra.featuresHeading,
        additionalButtonText: firstExtra.buttonText,
      },
      additional: {
        shown: shown(extra),
        badge: extra.sectionHeader?.badge,
        title: extra.sectionHeader?.titlePrefix,
        highlight: extra.sectionHeader?.highlightedTitle,
        text: extra.sectionHeader?.description,
      },
      faq: {
        shown: shown(faq),
        badge: faq.sectionHeader?.badge,
        title: faq.sectionHeader?.titlePrefix,
        highlight: faq.sectionHeader?.highlightedTitle,
        text: faq.sectionHeader?.description,
        searchHint: faq.sectionHeader?.searchPlaceholder,
        ...QUESTION_SEARCH_WORDS,
        questions: questions.map(({ category, question, answer }) => ({ category, question, answer })),
        helpTitle: faq.helpBox?.title,
        helpText: faq.helpBox?.description,
        helpButtonText: faq.helpBox?.buttonText,
        helpWhatsappText: faq.helpBox?.whatsappText,
      },
      banner: {
        shown: shown(banner),
        badge: banner.tag,
        title: banner.title,
        text: banner.description,
        buttonText: banner.buttonText,
      },
      seo: PAGE_SEO['services-page'],
    },
  }
}

const blogPage = (copy: Copy): Item => {
  const hero = one(copy, 'emirateBlogHero')
  return {
    source: 'page:blog-page',
    global: 'blog-page',
    status: 'published',
    data: {
      words: BLOG_WORDS,
      hero: {
        shown: shown(hero),
        badge: hero.badge,
        title: hero.title,
        highlight: hero.highlightedTitle,
        subtitle: hero.subtitle,
        text: hero.description,
        stats: list(hero.stats).map(({ value, label }) => ({ value, label })),
      },
      seo: PAGE_SEO['blog-page'],
    },
  }
}

const PLATFORMS: Record<string, string> = {
  linkedin: 'linkedin',
  instagram: 'instagram',
  'x (twitter)': 'twitter',
  x: 'twitter',
  twitter: 'twitter',
  facebook: 'facebook',
  youtube: 'youtube',
}

/** `https://wa.me/971509432297` becomes `+971509432297`, spaced like the phone when it's the same. */
const whatsappNumber = (link: string, phone: string) => {
  const digits = link.replace(/\D/g, '')
  return phone.replace(/\D/g, '') === digits ? phone : `+${digits}`
}

/** "Iris+Bay+Tower,+Business+Bay,+Dubai" in the map's address becomes the place to show. */
const mapPlace = (embed: string) => {
  const query = new URL(embed.replace('{zoom}', '15')).searchParams.get('q')
  if (!query) throw new Error('The map address has no place in it.')
  return query
}

const companyDetails = (copy: Copy): Item => {
  const footer = one(copy, 'emirateFooter')
  const navbar = one(copy, 'emirateNavbar')
  const seo = one(copy, 'emirateGlobalSeo')
  const location = one(copy, 'emirateAboutLocation')
  const office = location.cards?.headOffice ?? {}
  const schedule = list(location.cards?.workingHours?.schedule)
  const phone = String(footer.phone).trim()
  return {
    source: 'settings:company-details',
    global: 'company-details',
    data: {
      name: seo.siteName,
      legalName: seo.organizationName,
      about: seo.organizationDescription,
      phone,
      whatsapp: whatsappNumber(String(navbar.whatsappUrl), phone),
      // ADR-0025 R1: the email visitors see in the footer.
      email: String(footer.email).trim(),
      address: { unit: office.unit, building: office.building, area: seo.addressLocality, country: seo.addressCountry },
      mapLink: location.googleMapsUrl,
      mapPlace: mapPlace(String(location.mapEmbedUrl)),
      ...OFFICE_POSITION,
      hours: schedule.map((line) => {
        const [opens, closes] = String(line.hours).split(/\s+[–-]\s+/)
        return line.isClosed ? { days: line.days, closed: true } : { days: line.days, closed: false, opens, closes }
      }),
      social: list(seo.socialLinks).map((link) => {
        const platform = PLATFORMS[String(link.platform).trim().toLowerCase()]
        if (!platform) throw new Error(`Payload has no social platform called "${link.platform}".`)
        return { platform, link: link.url }
      }),
    },
  }
}

/** `services/visa-services` and `/services/visa-services` both name the service `visa-services`. */
const serviceLink = (href: string) => {
  const match = /^\/?services\/([a-z0-9-]+)\/?$/.exec(href.trim())
  if (!match) throw new Error(`The footer link "${href}" isn't a service page.`)
  return match[1]
}

/** #174 (ADR-0029 Q59): the website adds "©" and the year, so the copied line starts after them. */
export const copyrightText = (line: string) => line.replace(/^\s*(©|\(c\))?\s*(\d{4}\s*)?/i, '').trim()

const sameLinks = (a: { label: unknown; page: unknown }[], b: { label: unknown; page: unknown }[]) =>
  a.length === b.length && a.every((link, i) => link.label === b[i].label && link.page === b[i].page)

const headerFooter = (copy: Copy): Item => {
  const footer = one(copy, 'emirateFooter')
  const navbar = one(copy, 'emirateNavbar')
  const links = (value: unknown) => list(value).map(({ name, href }) => ({ label: name, page: href }))
  return {
    source: 'settings:header-footer',
    global: 'header-footer',
    data: {
      menu: links(navbar.navLinks),
      footerText: footer.description,
      // #174 (ADR-0029 Q63): quick links that match the menu aren't kept twice.
      sameAsMenu: sameLinks(links(footer.quickLinks), links(navbar.navLinks)),
      quickLinks: links(footer.quickLinks),
      footerServices: list(footer.coreServices).map((link) => serviceRef(copy, serviceLink(String(link.href)))),
      copyright: copyrightText(String(footer.copyrightText ?? '')),
    },
  }
}

/** ADR-0025 R4: the 10 brand colours start at their defaults. */
/** REQ-077 (ADR-0029 Q21): the header logo moves to Brand, and #174 (Q62) the footer logo too. The icon is uploaded there by an admin. */
const brand = (copy: Copy): Item => ({
  source: 'settings:brand',
  global: 'brand',
  data: { logo: picture(one(copy, 'emirateNavbar').logo), footerLogo: picture(one(copy, 'emirateFooter').logo) },
})

/** REQ-066 (ADR-0029 Q41): today's shared wording, published, so the site reads the same. */
const siteText = (): Item => ({ source: 'page:site-text', global: 'site-text', status: 'published', data: SITE_TEXT })

const FIXED_RULES = ['/admin', '/api/', '/api', '/preview', '/site-refresh']
const keepOut = (paths: unknown) =>
  ((paths as string[] | undefined) ?? [])
    .map((path) => `/${String(path).trim().replace(/^\/+/, '')}`)
    .filter((path) => path !== '/' && !FIXED_RULES.includes(path))
    .map((address) => ({ address }))

const searchTracking = (copy: Copy): Item => {
  const seo = one(copy, 'emirateGlobalSeo')
  return {
    source: 'settings:search-tracking',
    global: 'search-tracking',
    data: {
      // #174 (ADR-0029 Q60): Sanity's site name is also the company name, so both are left empty and use it.
      defaultTitle: seo.defaultSeoTitle,
      defaultDescription: seo.defaultMetaDescription,
      // REQ-075 (Q41): today's title ending. REQ-073: the old extra robots.txt addresses, minus the fixed ones.
      titleEnding: '',
      siteName: '',
      keepOut: keepOut(seo.disallowedPaths),
      tagManager: { on: Boolean(seo.gtmEnabled), code: seo.gtmContainerId },
      analytics: { on: Boolean(seo.gaEnabled), code: seo.gaMeasurementId },
      pixel: { on: false },
    },
  }
}

/** Each page, and the Sanity items it is made from. A page with none of them in the copy is skipped. */
const PAGES: [(copy: Copy) => Item, string[]][] = [
  [companyDetails, ['emirateFooter', 'emirateNavbar', 'emirateGlobalSeo', 'emirateAboutLocation']],
  [headerFooter, ['emirateFooter', 'emirateNavbar']],
  [brand, ['emirateGlobalSeo', 'emirateNavbar', 'emirateFooter']],
  [searchTracking, ['emirateGlobalSeo']],
  [home, ['emirateHomeHero', 'emirateHomePricing', 'emirateHomeServices', 'emirateHomeContact', 'emirateHomeFaq']],
  [about, ['emirateAboutHero', 'emirateAboutVision', 'emirateAboutLocation']],
  [servicesPage, ['emirateServicesHero', 'emirateServicesFaq', 'emirateServicesCta']],
  [blogPage, ['emirateBlogHero']],
  [siteText, ['emirateNavbar']],
]

/** After the lists, because pages link to services, posts and pictures. */
export const pages = (copy: Copy): Item[] =>
  PAGES.filter(([, types]) => copy.docs.some((doc) => types.includes(doc._type))).map(([build]) => build(copy))

