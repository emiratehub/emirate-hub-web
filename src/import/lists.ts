import { toWebName } from '../cms/fields/web-name'
import { ADDITIONAL_PICTURE, additionalDetails, HERO_OFFER_TITLE } from './code-texts'
import { type Copy, ofType, page, pictureId, positionOf, webNameOf } from './copy'
import { pictureRef, stockRef } from './pictures'
import type { Item } from './run'

/** The lists: services, offers, lead statuses, categories, testimonials and draft posts. */

type Keyed = { _key: string }
const statusOf = (active: unknown) => (active === false ? 'draft' : 'published')
const picture = (image: unknown) => {
  const id = pictureId(image)
  return id ? pictureRef(id) : undefined
}
const texts = (list: unknown) => ((list as string[] | undefined) ?? []).map((text) => ({ text }))

/**
 * REQ-078 (ADR-0029 Q29): today's Service Overview rows, from the timeline and authority. The fixed
 * "Compliance: 100% Guaranteed" row is left out until the owner decides which services can promise it.
 */
const overview = (timeline: string, authority: string) => [
  { label: 'Estimated Turnaround', value: timeline },
  { label: 'Jurisdiction', value: authority },
  { label: 'Advisory', value: 'Dedicated Manager' },
]

/** A web name made from a title, such as `freezone-lifetime-visa`. */
/** REQ-084 (#77-3): Payload's own rule. A title it can't use, such as one in Arabic, falls back to the card's key. */
export const webNameFrom = (title: string, key: string) => toWebName(title) || toWebName(`offer-${key}`)

type MainService = {
  title: string
  slug: unknown
  number: string
  tag: string
  description: string
  image: unknown
  keyFeatures?: string[]
  timeline: string
  jurisdiction: string
  steps: { title: string; description: string }[]
  active?: boolean
}

/** ADR-0025 R8: every Sanity service becomes a main service. */
const mainServices = (copy: Copy): Item[] =>
  ofType<MainService>(copy, 'emirateCorporateService')
    .sort((a, b) => positionOf(a.number, 99) - positionOf(b.number, 99))
    .map((service, n) => ({
      source: `emirateCorporateService:${service._id}`,
      collection: 'services',
      status: statusOf(service.active),
      data: {
        title: service.title,
        webName: webNameOf(service.slug),
        type: 'main',
        position: positionOf(service.number, n + 1),
        tag: service.tag,
        description: service.description,
        image: picture(service.image),
        keyFeatures: texts(service.keyFeatures),
        overview: overview(service.timeline, service.jurisdiction),
        steps: (service.steps ?? []).map(({ title, description }) => ({ title, description })),
      },
    }))

type Additional = Keyed & {
  id: string
  title: string
  badge: string
  description: string
  number: string
  features?: string[]
  active?: boolean
}

/** The page details come from the website's code, as the live pages show them today. */
const additionalServices = (copy: Copy): Item[] =>
  (page<{ services: Additional[] }>(copy, 'emirateAdditionalServicesSection')?.services ?? []).map((service, n) => {
    const webName = service.id.trim()
    return {
      source: `emirateAdditionalServicesSection:${webName}`,
      collection: 'services',
      status: statusOf(service.active),
      data: {
        title: service.title,
        webName,
        type: 'additional',
        position: positionOf(service.number, n + 1),
        tag: service.badge,
        description: service.description,
        image: stockRef(ADDITIONAL_PICTURE),
        keyFeatures: texts(service.features),
        ...additionalPage(webName),
      },
    }
  })

const additionalPage = (webName: string) => {
  const { timeline, authority, steps } = additionalDetails(webName)
  return { overview: overview(timeline, authority), steps }
}

export const HERO_OFFER = 'offer:hero'

/** ADR-0025 R3: offers for the top banner and each price card, so their enquiries are accepted. */
type PriceCard = Keyed & {
  title: string
  tagline?: string
  badge?: string
  icon?: string
  startingAt?: string
  price?: unknown
  features?: string[]
  isPopular?: boolean
}
const price = (value: unknown) => Number(String(value).replace(/[^0-9.]/g, ''))

/** #168 (ADR-0029 Q57): a price card's details go onto its own offer. */
const cardOf = (card: PriceCard) => ({
  tagline: card.tagline,
  badge: card.badge,
  icon: String(card.icon).trim(),
  priceLabel: card.startingAt,
  price: price(card.price),
  features: texts(card.features),
  popular: Boolean(card.isPopular),
})

const offers = (copy: Copy): Item[] => {
  const hero = page<{ serviceSlug?: string }>(copy, 'emirateHomeHero')
  const cards = page<{ cards?: PriceCard[] }>(copy, 'emirateHomePricing')?.cards ?? []
  const offer = (source: string, title: string, webName: string, position: number, card?: PriceCard): Item => ({
    source,
    collection: 'services',
    status: 'published',
    data: { title, webName, type: 'offer', position, ...(card && { card: cardOf(card) }) },
  })
  return [
    ...(hero?.serviceSlug ? [offer(HERO_OFFER, HERO_OFFER_TITLE, hero.serviceSlug.trim(), 1)] : []),
    ...cards.map((card, n) => offer(priceCardOffer(card._key), card.title.trim(), webNameFrom(card.title, card._key), n + 2, card)),
  ]
}
export const priceCardOffer = (key: string) => `offer:emirateHomePricing:${key}`

type LeadStatus = {
  title: string
  slug: unknown
  order: number
  outcome: string
  isDefault?: boolean
  isActive?: boolean
  color: string
  bgColor: string
  borderColor: string
  textColor: string
}

const leadStatuses = (copy: Copy): Item[] =>
  ofType<LeadStatus>(copy, 'leadStatus')
    // The default first, so saving it never changes another status (REQ-003).
    .sort((a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)) || a.order - b.order)
    .map((status) => ({
      source: `leadStatus:${status._id}`,
      collection: 'lead-statuses',
      data: {
        title: status.title,
        webName: webNameOf(status.slug),
        // Sanity counts from 0, Payload from 1.
        position: status.order + 1,
        outcome: status.outcome,
        isDefault: Boolean(status.isDefault),
        isActive: status.isActive !== false,
        colours: { main: status.color, background: status.bgColor, border: status.borderColor, text: status.textColor },
      },
    }))

/** "All Articles" is the blog's filter for everything, not a category. */
const categories = (copy: Copy): Item[] =>
  (page<{ categories?: (Keyed & { id: string; label: string })[] }>(copy, 'emirateBlogSettings')?.categories ?? [])
    .filter((category) => category.id.trim() !== 'all')
    .map((category, n) => ({
      source: `emirateBlogSettings:${category._key}`,
      collection: 'categories',
      data: { title: category.label, webName: category.id.trim(), position: n + 1 },
    }))

type Testimonial = Keyed & {
  name: string
  role?: string
  company?: string
  quote: string
  image?: unknown
  rating?: number
  leftPercent?: number
  topPercent?: number
  active?: boolean
}

const testimonials = (copy: Copy): Item[] =>
  (page<{ testimonials?: Testimonial[] }>(copy, 'emirateHomeTestimonials')?.testimonials ?? []).map((person) => ({
    source: `emirateHomeTestimonials:${person._key}`,
    collection: 'testimonials',
    status: statusOf(person.active),
    data: {
      name: person.name,
      role: person.role,
      company: person.company,
      quote: person.quote,
      picture: picture(person.image),
      rating: String(person.rating ?? 5),
      place: { fromLeft: person.leftPercent ?? 50, fromTop: person.topPercent ?? 50 },
    },
  }))

export const homePost = (id: string) => `emirateHomeBlogSection:${id.trim()}`

/** ADR-0025 R6: the home page's blog cards become draft posts, which visitors never see. */
const draftPosts = (copy: Copy): Item[] =>
  (page<{ blogs?: (Keyed & { id: string; title: string; excerpt: string; image?: unknown })[] }>(
    copy,
    'emirateHomeBlogSection',
  )?.blogs ?? []).map((card) => ({
    source: homePost(card.id),
    collection: 'posts',
    status: 'draft',
    data: { title: card.title, webName: card.id.trim(), excerpt: card.excerpt, image: picture(card.image) },
  }))

/** In an order where each item's links already exist. */
export const lists = (copy: Copy): Item[] => [
  ...leadStatuses(copy),
  ...categories(copy),
  ...mainServices(copy),
  ...additionalServices(copy),
  ...offers(copy),
  ...testimonials(copy),
  ...draftPosts(copy),
]

