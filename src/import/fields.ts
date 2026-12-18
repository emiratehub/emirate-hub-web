import type { SanityDoc } from './snapshot'

/**
 * REQ-020: where every Sanity field goes. `to` names a Payload field as `list-or-page.path`, and
 * `dropped` says why it isn't copied. An unlisted field stops the import, so nothing is lost by
 * accident. `docs/import-fields.md` is made from this file.
 */
export type Rule = { to: string } | { dropped: string }
type TypeRules = Record<string, Rule>

const to = (target: string): Rule => ({ to: target })
const drop = (reason: string): Rule => ({ dropped: reason })

const WHY = {
  colour: 'Colours come from the 10 brand colours (ADR-0011, ADR-0025 R4)',
  enquiry: 'Always goes to the enquiry form, so the address is fixed',
  breadcrumb: 'Made from the page itself',
  order: 'The order of the list is kept instead',
  oneOnPage: 'Same on every card, so it is entered once on the page',
  service: 'The card shows the service\'s own text and picture (REQ-011)',
  company: 'Entered once in Company details',
  fixed: 'Fixed by the website code, not something editors change',
  template: 'Left over from a template. Neither the website nor the CRM reads it',
  picture: 'Payload reads these details again from the copied file',
  unshown: 'Never shown on the website, not even on the live site (#180)',
  homeQuestions: 'The home questions took the Services page look, which has no picture (#192)',
} as const

/** A section's on/off switch. */
const shown = (target: string) => to(`${target}.shown`)
const colours = (...names: string[]) => Object.fromEntries(names.map((name) => [name, drop(WHY.colour)]))
const breadcrumb = {
  'breadcrumb.label': drop(WHY.breadcrumb),
  'breadcrumb.parentHref': drop(WHY.breadcrumb),
  'breadcrumb.parentLabel': drop(WHY.breadcrumb),
}

export const FIELDS: Record<string, TypeRules | { dropped: string }> = {
  emirateHomeHero: {
    active: shown('home.hero'),
    'heading.prefix': to('home.hero.before'),
    'heading.highlightedText': to('home.hero.highlight'),
    'heading.highlightedBoldKeyword': to('home.hero.highlightBold'),
    subheading: to('home.hero.subheading'),
    description: to('home.hero.text'),
    backgroundImages: to('home.hero.images'),
    backgroundImage: drop('The site shows the list of pictures whenever it has one, as it does'),
    buttonText: to('home.hero.buttonText'),
    serviceSlug: to('home.hero.service'),
    buttonHref: drop(WHY.enquiry),
    ...colours('backgroundColor', 'buttonBackgroundColor', 'buttonTextColor', 'descriptionColor', 'headingColor', 'highlightColor', 'subheadingColor'),
  },
  emirateHomePricing: {
    active: shown('home.pricing'),
    badge: to('home.pricing.badge'),
    title: to('home.pricing.title'),
    highlightedTitle: to('home.pricing.highlight'),
    description: to('home.pricing.text'),
    // #168 (ADR-0029 Q57): each card becomes an offer that holds its own details.
    'cards[].title': to('services.title'),
    'cards[].tagline': to('services.card.tagline'),
    'cards[].badge': to('services.card.badge'),
    'cards[].icon': to('services.card.icon'),
    'cards[].startingAt': to('services.card.priceLabel'),
    'cards[].price': to('services.card.price'),
    'cards[].currency': drop('Prices are in AED, as every card says today'),
    'cards[].features': to('services.card.features[].text'),
    'cards[].isPopular': to('services.card.popular'),
    'cards[].featuresHeading': to('home.pricing.featuresHeading'),
    'cards[].buttonText': to('home.pricing.buttonText'),
    'cards[].buttonHref': drop(WHY.enquiry),
    ...colours(
      'backgroundColor', 'descriptionColor', 'highlightColor', 'highlightedCardColor', 'highlightedCardTextColor', 'titleColor',
      'cards[].buttonBackgroundColor', 'cards[].buttonBorderColor', 'cards[].buttonTextColor', 'cards[].cardBackgroundColor',
      'cards[].cardTextColor', 'cards[].cardTitleColor', 'cards[].featuresTextColor', 'cards[].priceColor',
    ),
  },
  emirateHomeServices: {
    active: shown('home.services'),
    badge: to('home.services.badge'),
    titlePrefix: to('home.services.before'),
    highlightedTitle: to('home.services.highlight'),
    titleSuffix: to('home.services.after'),
    description: to('home.services.text'),
    'services[].slug': to('home.services.services'),
    'services[].buttonText': to('home.services.cardButtonText'),
    'services[].title': drop(WHY.service),
    'services[].description': drop(WHY.service),
    'services[].image': drop(WHY.service),
    'services[].tag': drop(WHY.service),
    'services[].number': drop(WHY.order),
    'services[].active': drop('All three are shown today. Remove a service from the list to hide it'),
    viewAllButtonText: to('home.services.buttonText'),
    viewAllButtonHref: drop('Always the Services page'),
    ...colours('backgroundColor', 'descriptionColor', 'highlightColor', 'titleColor', 'services[].cardTextColor', 'services[].cardTitleColor'),
  },
  emirateHomeContact: {
    active: shown('home.contact'),
    badge: to('home.contact.badge'),
    titlePrefix: to('home.contact.title'),
    highlightedTitle: to('home.contact.highlight'),
    description: to('home.contact.text'),
    formTitle: to('home.contact.formTitle'),
    formDescription: to('home.contact.formText'),
    advisorImage: to('home.contact.picture'),
    advisorStatusText: to('home.contact.statusText'),
    advisorCalloutText: to('home.contact.calloutText'),
    confidentialityText: to('home.contact.privacyText'),
    responseTimeText: to('home.contact.responseText'),
    ...colours(
      'backgroundColor', 'descriptionColor', 'formBackgroundColor', 'formTextColor', 'formTitleColor', 'highlightColor',
      'submitButtonBackgroundColor', 'submitButtonTextColor', 'titleColor',
    ),
  },
  emirateHomeTestimonials: {
    active: shown('home.testimonials'),
    title: to('home.testimonials.title'),
    description: to('home.testimonials.text'),
    buttonText: to('home.testimonials.buttonText'),
    buttonHref: drop(WHY.enquiry),
    'testimonials[].name': to('testimonials.name'),
    'testimonials[].role': to('testimonials.role'),
    'testimonials[].company': to('testimonials.company'),
    'testimonials[].quote': to('testimonials.quote'),
    'testimonials[].image': to('testimonials.picture'),
    'testimonials[].rating': to('testimonials.rating'),
    'testimonials[].leftPercent': to('testimonials.place.fromLeft'),
    'testimonials[].topPercent': to('testimonials.place.fromTop'),
    'testimonials[].active': to('testimonials._status'),
    ...colours('backgroundColor', 'descriptionColor', 'titleColor'),
  },
  emirateHomeBlogSection: {
    active: shown('home.blog'),
    title: to('home.blog.title'),
    subtitle: to('home.blog.subtitle'),
    viewAllText: to('home.blog.buttonText'),
    viewAllHref: drop('Always the Blog page'),
    titleHref: drop('Always the Blog page'),
    // ADR-0025 R6: the cards become draft posts.
    'blogs[].id': to('posts.webName'),
    'blogs[].title': to('posts.title'),
    'blogs[].excerpt': to('posts.excerpt'),
    'blogs[].image': to('posts.image'),
    'blogs[].active': drop('They become drafts, which visitors never see (ADR-0025 R6)'),
    ...colours(
      'backgroundColor', 'buttonArrowColor', 'buttonColor', 'buttonHoverTextColor', 'buttonTextColor', 'cardTextColor',
      'cardTitleColor', 'subtitleColor', 'titleColor',
    ),
  },
  emirateHomeFaq: {
    active: shown('home.faq'),
    title: to('home.faq.title'),
    subtitle: to('home.faq.subtitle'),
    image: drop(WHY.homeQuestions),
    'faqs[].question': to('home.faq.questions[].question'),
    'faqs[].answer': to('home.faq.questions[].answer'),
    ...colours('answerColor', 'backgroundColor', 'questionColor', 'subtitleColor', 'titleColor'),
  },
  emirateAboutHero: {
    active: shown('about.hero'),
    title: to('about.hero.title'),
    highlightedTitle: to('about.hero.highlight'),
    bottomDescription: to('about.hero.text'),
    'centerCard.title': to('about.hero.cardTitle'),
    'centerCard.description': to('about.hero.cardText'),
    'centerCard.badgeIcon': drop(WHY.fixed),
    'images.topLeft': to('about.hero.topLeft'),
    'images.bottomLeft': to('about.hero.bottomLeft'),
    'images.topRight': to('about.hero.topRight'),
    'images.bottomRight': to('about.hero.bottomRight'),
    ...breadcrumb,
    ...colours('backgroundColor', 'cardBackgroundColor', 'cardTextColor', 'cardTitleColor', 'descriptionColor', 'highlightColor', 'titleColor'),
  },
  emirateAboutVision: {
    active: shown('about.vision'),
    'header.title': to('about.vision.title'),
    'header.subtitle': to('about.vision.subtitle'),
    'vision.title': to('about.vision.visionTitle'),
    'vision.description': to('about.vision.visionText'),
    'mission.title': to('about.vision.missionTitle'),
    'mission.description': to('about.vision.missionText'),
    'images.column1': to('about.vision.first'),
    'images.column2': to('about.vision.second'),
    'images.column3': to('about.vision.third'),
    'images.column4': to('about.vision.fourth'),
    ...colours('backgroundColor', 'cardTextColor', 'cardTitleColor', 'subtitleColor', 'titleColor'),
  },
  emirateAboutLocation: {
    active: shown('about.location'),
    badge: to('about.location.badge'),
    'header.titlePrefix': to('about.location.title'),
    'header.highlight': to('about.location.highlight'),
    'header.description': to('about.location.text'),
    buttonText: to('about.location.buttonText'),
    'cards.headOffice.badge': to('about.location.addressLabel'),
    'cards.workingHours.badge': to('about.location.hoursLabel'),
    'cards.accessibility.badge': to('about.location.accessLabel'),
    'cards.accessibility.title': to('about.location.accessTitle'),
    'cards.accessibility.description': to('about.location.accessText'),
    'cards.headOffice.unit': to('company-details.address.unit'),
    'cards.headOffice.building': to('company-details.address.building'),
    'cards.headOffice.location': drop('The area and the country together, which Company details keeps apart'),
    'cards.workingHours.schedule[].days': to('company-details.hours[].days'),
    'cards.workingHours.schedule[].hours': to('company-details.hours[].opens'),
    'cards.workingHours.schedule[].isClosed': to('company-details.hours[].closed'),
    googleMapsUrl: to('company-details.mapLink'),
    mapEmbedUrl: to('company-details.mapPlace'),
    defaultZoom: drop(WHY.fixed),
    minZoom: drop(WHY.fixed),
    maxZoom: drop(WHY.fixed),
    ...colours('backgroundColor', 'cardBackgroundColor', 'cardTextColor', 'cardTitleColor', 'descriptionColor', 'highlightColor', 'titleColor'),
  },
  emirateServicesHero: {
    active: shown('services-page.hero'),
    title: to('services-page.hero.title'),
    highlightedTitle: to('services-page.hero.highlight'),
    subheading: to('services-page.hero.subheading'),
    description: to('services-page.hero.text'),
    buttonText: to('services-page.hero.buttonText'),
    backgroundImage: to('services-page.hero.picture'),
    buttonHref: drop(WHY.enquiry),
    ...breadcrumb,
    ...colours('backgroundColor', 'descriptionColor', 'highlightColor', 'subheadingColor', 'titleColor'),
  },
  emirateCorporateService: {
    active: to('services._status'),
    title: to('services.title'),
    slug: to('services.webName'),
    number: to('services.position'),
    tag: to('services.tag'),
    description: to('services.description'),
    image: to('services.image'),
    keyFeatures: to('services.keyFeatures[].text'),
    timeline: to('services.overview[].value'),
    jurisdiction: to('services.overview[].value'),
    'steps[].title': to('services.steps[].title'),
    'steps[].description': to('services.steps[].description'),
    'steps[].step': drop(WHY.order),
    serviceType: drop('The website treats both kinds the same, so all are main services (ADR-0025 R8)'),
    featuresHeading: to('services-page.words.mainFeaturesHeading'),
    buttonText: to('services-page.words.mainButtonText'),
    buttonHref: drop(WHY.enquiry),
    ...colours('backgroundColor', 'buttonBackgroundColor', 'buttonTextColor', 'descriptionColor', 'featuresTextColor', 'tagColor', 'titleColor'),
  },
  emirateAdditionalServicesSection: {
    active: shown('services-page.additional'),
    'sectionHeader.badge': to('services-page.additional.badge'),
    'sectionHeader.titlePrefix': to('services-page.additional.title'),
    'sectionHeader.highlightedTitle': to('services-page.additional.highlight'),
    'sectionHeader.description': to('services-page.additional.text'),
    'services[].id': to('services.webName'),
    'services[].title': to('services.title'),
    'services[].badge': to('services.tag'),
    'services[].description': to('services.description'),
    'services[].number': to('services.position'),
    'services[].features': to('services.keyFeatures[].text'),
    'services[].active': to('services._status'),
    'services[].featuresHeading': to('services-page.words.additionalFeaturesHeading'),
    'services[].buttonText': to('services-page.words.additionalButtonText'),
    'services[].buttonHref': drop(WHY.enquiry),
    ...colours('backgroundColor', 'descriptionColor', 'highlightColor', 'titleColor'),
  },
  emirateServicesFaq: {
    active: shown('services-page.faq'),
    'sectionHeader.badge': to('services-page.faq.badge'),
    'sectionHeader.titlePrefix': to('services-page.faq.title'),
    'sectionHeader.highlightedTitle': to('services-page.faq.highlight'),
    'sectionHeader.description': to('services-page.faq.text'),
    'sectionHeader.searchPlaceholder': to('services-page.faq.searchHint'),
    'items[].category': to('services-page.faq.questions[].category'),
    'items[].question': to('services-page.faq.questions[].question'),
    'items[].answer': to('services-page.faq.questions[].answer'),
    'items[].number': drop(WHY.order),
    'helpBox.title': to('services-page.faq.helpTitle'),
    'helpBox.description': to('services-page.faq.helpText'),
    'helpBox.buttonText': to('services-page.faq.helpButtonText'),
    'helpBox.whatsappText': to('services-page.faq.helpWhatsappText'),
    'helpBox.active': drop('Shown today, and always shown with its section'),
    'helpBox.buttonHref': drop(WHY.enquiry),
    'helpBox.whatsappHref': drop('Made from the WhatsApp number in Company details'),
    ...colours('answerColor', 'backgroundColor', 'descriptionColor', 'highlightColor', 'questionColor', 'titleColor'),
  },
  emirateServicesCta: {
    active: shown('services-page.banner'),
    tag: to('services-page.banner.badge'),
    title: to('services-page.banner.title'),
    description: to('services-page.banner.text'),
    buttonText: to('services-page.banner.buttonText'),
    buttonHref: drop(WHY.enquiry),
    ...colours('backgroundColor', 'descriptionColor', 'tagColor', 'titleColor'),
  },
  emirateBlogHero: {
    active: shown('blog-page.hero'),
    badge: to('blog-page.hero.badge'),
    title: to('blog-page.hero.title'),
    highlightedTitle: to('blog-page.hero.highlight'),
    subtitle: to('blog-page.hero.subtitle'),
    description: to('blog-page.hero.text'),
    'stats[].value': to('blog-page.hero.stats[].value'),
    'stats[].label': to('blog-page.hero.stats[].label'),
    ...breadcrumb,
    ...colours('backgroundColor', 'descriptionColor', 'highlightColor', 'subtitleColor', 'titleColor'),
  },
  emirateBlogSettings: {
    'categories[].id': to('categories.webName'),
    'categories[].label': to('categories.title'),
    active: drop('The filters show whenever there are posts'),
    ...colours('backgroundColor'),
  },
  emirateContactConfig: {
    options: drop('The form lists the published services instead (Phase 4)'),
    'options[].label': drop('The form lists the published services instead (Phase 4)'),
    'options[].value': drop('The form lists the published services instead (Phase 4)'),
    selectPlaceholder: drop(WHY.fixed),
    ...colours('backgroundColor'),
  },
  emirateNavbar: {
    logo: to('brand.logo'),
    logoAlt: drop('It said "emirate-logo", so the logo gets a better description (ADR-0025 R7)'),
    'navLinks[].name': to('header-footer.menu[].label'),
    'navLinks[].href': to('header-footer.menu[].page'),
    ctaText: drop(WHY.unshown),
    ctaHref: drop(WHY.enquiry),
    phone: drop(WHY.company),
    whatsappUrl: to('company-details.whatsapp'),
    ...colours('activeLinkColor', 'backgroundColor', 'linkColor', 'mobileIconColor', 'phoneColor'),
  },
  emirateFooter: {
    logo: to('brand.footerLogo'),
    description: to('header-footer.footerText'),
    copyrightText: to('header-footer.copyright'),
    'quickLinks[].name': to('header-footer.quickLinks[].label'),
    'quickLinks[].href': to('header-footer.quickLinks[].page'),
    'coreServices[].href': to('header-footer.footerServices'),
    'coreServices[].name': drop(WHY.service),
    email: to('company-details.email'),
    phone: to('company-details.phone'),
    'headOffice.title': drop(WHY.fixed),
    'headOffice.unit': drop(WHY.company),
    'headOffice.location': drop(WHY.company),
    'headOffice.mapsUrl': drop(WHY.company),
    workingHours: drop(WHY.company),
    ...colours(
      'backgroundColor', 'contactIconColor', 'contactTextColor', 'copyrightColor', 'headingColor', 'linkColor', 'officeCardBg',
      'socialIconColor', 'textColor',
    ),
  },
  emirateGlobalSeo: {
    siteName: to('company-details.name'),
    defaultSeoTitle: to('search-tracking.defaultTitle'),
    defaultMetaDescription: to('search-tracking.defaultDescription'),
    defaultOgImageAlt: drop('There is no default sharing picture to describe'),
    gtmEnabled: to('search-tracking.tagManager.on'),
    gtmContainerId: to('search-tracking.tagManager.code'),
    gaEnabled: to('search-tracking.analytics.on'),
    gaMeasurementId: to('search-tracking.analytics.code'),
    gaAnonymizeIp: drop('Google Analytics 4 always does this'),
    organizationName: to('company-details.legalName'),
    organizationDescription: to('company-details.about'),
    supportEmail: drop('ADR-0025 R1: visitors see the footer\'s email'),
    supportPhone: drop(WHY.company),
    addressStreet: drop(WHY.company),
    addressLocality: to('company-details.address.area'),
    addressCountry: to('company-details.address.country'),
    googleMapsUrl: drop(WHY.company),
    workingHours: drop(WHY.company),
    'socialLinks[].platform': to('company-details.social[].platform'),
    'socialLinks[].url': to('company-details.social[].link'),
    siteUrl: drop('Set where the site runs (SITE_URL)'),
    locale: drop(WHY.fixed),
    titleSeparator: drop(WHY.fixed),
    twitterCardType: drop(WHY.fixed),
    disallowedPaths: to('search-tracking.keepOut[].address'),
    defaultKeywords: drop('Search engines ignore keywords (ADR-0024 Q12)'),
  },
  leadStatus: {
    title: to('lead-statuses.title'),
    slug: to('lead-statuses.webName'),
    order: to('lead-statuses.position'),
    outcome: to('lead-statuses.outcome'),
    isDefault: to('lead-statuses.isDefault'),
    isActive: to('lead-statuses.isActive'),
    color: to('lead-statuses.colours.main'),
    bgColor: to('lead-statuses.colours.background'),
    borderColor: to('lead-statuses.colours.border'),
    textColor: to('lead-statuses.colours.text'),
  },
  'sanity.imageAsset': { dropped: WHY.picture },
  dashboardConfig: { dropped: WHY.template },
  themeSettings: { dropped: WHY.template },
  footer: { dropped: WHY.template },
  siteSettings: { dropped: WHY.template },
  service: { dropped: `${WHY.template}. It holds one test item, "test on"` },
}

/** A picture, a web name or a link counts as one field, as editors see it. */
const isOneField = (value: object) => {
  const { _type, _ref, asset } = value as { _type?: string; _ref?: unknown; asset?: unknown }
  return _type === 'image' || _type === 'slug' || _type === 'reference' || _ref !== undefined || asset !== undefined
}

/** Every field path in an item, such as `cards[].title`. */
export const fieldPaths = (doc: SanityDoc) => {
  const paths = new Set<string>()
  const walk = (value: unknown, path: string) => {
    if (Array.isArray(value)) {
      const isPlain = (item: unknown) => !item || typeof item !== 'object' || isOneField(item)
      if (value.every(isPlain)) paths.add(path)
      else value.forEach((item) => walk(item, `${path}[]`))
    } else if (value && typeof value === 'object' && !isOneField(value)) {
      for (const [key, inner] of Object.entries(value)) {
        if (!key.startsWith('_')) walk(inner, path ? `${path}.${key}` : key)
      }
    } else if (path) paths.add(path)
  }
  walk(doc, '')
  return [...paths]
}

/** Fields in the saved copy that this map doesn't list, such as `emirateHomeHero.newField`. */
export const unknownFields = (docs: SanityDoc[]) => {
  const unknown = new Set<string>()
  for (const doc of docs) {
    const rules = FIELDS[doc._type]
    if (!rules) unknown.add(`${doc._type} (the whole type)`)
    else if (!('dropped' in rules) || typeof rules.dropped !== 'string') {
      for (const path of fieldPaths(doc)) if (!(path in rules)) unknown.add(`${doc._type}.${path}`)
    }
  }
  return [...unknown].sort()
}

/** Refuses a copy with an unlisted field, before anything is written. */
export const checkFields = (docs: SanityDoc[]) => {
  const unknown = unknownFields(docs)
  if (unknown.length) {
    throw new Error(
      `These Sanity fields aren't in src/import/fields.ts, so nothing was imported: ${unknown.join(', ')}. ` +
        'Say where each goes, or why it is dropped.',
    )
  }
}
