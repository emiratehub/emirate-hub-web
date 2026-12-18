import type { CompanyDetail, Service, ServicesPage, SiteText } from '../../payload-types'
import type { ServiceDetailData } from '../../types/service/serviceDetail'
import type { AdditionalServicesData } from '../../types/service/additionalServices'
import type { FaqData } from '../../types/service/faq'
import type { ServicesHeroData } from '../../types/service/servicesHero'
import type { ServiceItem } from '../../types/service/servicesList'
import { enquiryHref } from './enquiry'
import { shown, text } from './shape'
import { screensOf } from './site'

/** #199: the breadcrumb's words, from Site text. */
type Path = SiteText['screenReader']

type Words = ServicesPage['words']
const number = (index: number) => String(index + 1).padStart(2, '0')
const ofType = (services: Service[], type: Service['type']) => services.filter((service) => service.type === type)
const features = (service: Service) => (service.keyFeatures ?? []).map((feature) => feature.text)

/** Main and additional services have their own page. Offers only show on the home page. */
export const servicePageFor = (service: Service | null) => (service && service.type !== 'offer' ? service : null)

const listItem = (service: Service, index: number, words: Words): ServiceItem => ({
  id: service.webName,
  slug: service.webName,
  number: number(index),
  tag: service.tag ?? '',
  title: service.title,
  serviceType: service.type === 'main' ? 'main service' : 'normal service',
  active: true,
  image: screensOf(service, 'image'),
  description: service.description ?? '',
  featuresHeading: words.mainFeaturesHeading,
  keyFeatures: features(service),
  buttonText: words.mainButtonText,
  buttonHref: `/services/${service.webName}`,
  enquiryHref: enquiryHref(service),
})

/** The services page's sections, shaped for its components. A section that is switched off is null. */
export const servicesSections = (page: ServicesPage, services: Service[], company: CompanyDetail | null, path: Partial<Path> = {}) => {
  const { hero, words, additional, faq, banner } = page
  return {
    hero: shown(hero)
      ? ({
          active: true,
          title: text(hero.title),
          highlightedTitle: text(hero.highlight),
          subheading: text(hero.subheading),
          description: text(hero.text),
          buttonText: text(hero.buttonText),
          buttonHref: enquiryHref(),
          backgroundImage: screensOf(hero, 'picture'),
          breadcrumb: { parentLabel: text(path.home), parentHref: '/', label: text(path.services) },
        } satisfies ServicesHeroData)
      : null,
    list: ofType(services, 'main').map((service, index) => listItem(service, index, words)),
    additional: shown(additional)
      ? ({
          active: true,
          sectionHeader: { badge: text(additional.badge), titlePrefix: text(additional.title), highlightedTitle: text(additional.highlight), description: text(additional.text) },
          services: ofType(services, 'additional').map((service, index) => ({
            id: service.webName,
            number: number(index),
            badge: service.tag ?? '',
            title: service.title,
            description: service.description ?? '',
            featuresHeading: words.additionalFeaturesHeading,
            features: features(service),
            buttonText: words.additionalButtonText,
            buttonHref: `/services/${service.webName}`,
            enquiryHref: enquiryHref(service),
          })),
        } satisfies AdditionalServicesData)
      : null,
    faq: shown(faq)
      ? ({
          active: true,
          sectionHeader: { badge: text(faq.badge), titlePrefix: text(faq.title), highlightedTitle: text(faq.highlight), description: text(faq.text), searchPlaceholder: text(faq.searchHint), noMatch: text(faq.noMatch), clearSearch: text(faq.clearSearch) },
          helpBox: {
            active: true,
            title: text(faq.helpTitle),
            description: text(faq.helpText),
            buttonText: text(faq.helpButtonText),
            buttonHref: enquiryHref(),
            whatsappText: text(faq.helpWhatsappText),
            whatsappHref: company ? `https://wa.me/${company.whatsapp.replace(/\D/g, '')}` : '',
          },
          items: (faq.questions ?? []).map((item, index) => ({ id: index, number: number(index), category: item.category, question: item.question, answer: item.answer })),
        } satisfies FaqData)
      : null,
    cta: shown(banner)
      ? { active: true, tag: text(banner.badge), title: text(banner.title), description: text(banner.text), buttonText: text(banner.buttonText), buttonHref: enquiryHref() }
      : null,
  }
}

/** One service's own page. */
export const serviceDetail = (service: Service, words: Words): ServiceDetailData => ({
  ...listItem(service, Math.max(service.position - 1, 0), words),
  // REQ-023: additional services use their own wording, as on the old site.
  ...(service.type === 'additional' && { featuresHeading: words.additionalFeaturesHeading, buttonText: words.additionalButtonText }),
  overview: (service.overview ?? []).map(({ label, value, highlight }) => ({ label, value, highlight: highlight ?? false })),
  steps: (service.steps ?? []).map((step, index) => ({ step: number(index), title: step.title, description: step.description })),
})

/** Up to three other main services, in their order. */
export const relatedServices = (current: Service, services: Service[], words: Words) =>
  ofType(services, 'main')
    .filter((service) => service.webName !== current.webName)
    .slice(0, 3)
    .map((service) => serviceDetail(service, words))
