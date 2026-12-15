import type { Home, Media, Post, Service, Testimonial } from '../../payload-types'
import type { HomeBlogData } from '../../types/home/blog'
import type { HomeContactData } from '../../types/home/contact'
import type { HomeFaqData } from '../../types/home/faq'
import type { HeroData } from '../../types/home/hero'
import type { PricingData } from '../../types/home/pricing'
import type { HomeServiceData } from '../../types/home/service'
import type { TestimonialsData } from '../../types/home/testimonials'
import { pictureOf } from './site'

/** A linked item that this reader may see. Unpublished ones arrive as a bare ID. */
const loaded = <T extends object>(value: string | T | null | undefined): value is T => typeof value === 'object' && value !== null
const url = (value: string | Media | null | undefined) => pictureOf(value)?.url ?? ''
/** A box that only has to be filled in while its section is shown. */
const text = (value: string | null | undefined) => value ?? ''
const shown = <T extends { shown?: boolean | null }>(part: T | null | undefined): part is T => Boolean(part && part.shown !== false)

/** The home page's sections, shaped for its components. A section that is switched off is null. */
export const homeSections = (home: Home, { posts, testimonials }: { posts: Post[]; testimonials: Testimonial[] }) => {
  const { hero, pricing, services, contact, blog, faq } = home
  const offer = loaded(hero?.service) ? hero.service : null
  const picked = blog?.posts?.filter(loaded<Post>) ?? []
  const cards = (picked.length > 0 ? picked : posts).slice(0, 4)
  return {
    hero: shown(hero)
      ? ({
          active: true,
          heading: { prefix: text(hero.before), highlightedText: text(hero.highlight), highlightedBoldKeyword: hero.highlightBold ?? 'none' },
          subheading: text(hero.subheading),
          description: text(hero.text),
          backgroundImage: url(hero.images?.find(loaded<Media>)),
          backgroundImages: (hero.images ?? []).map(url).filter(Boolean),
          buttonText: text(hero.buttonText),
          buttonHref: '/#contact-us',
          serviceSlug: offer?.webName,
          serviceTitle: offer?.title,
        } satisfies HeroData & { serviceTitle?: string })
      : null,
    pricing: shown(pricing)
      ? ({
          active: true,
          badge: text(pricing.badge),
          title: text(pricing.title),
          highlightedTitle: text(pricing.highlight),
          description: text(pricing.text),
          cards: (pricing.cards ?? []).map((card, index) => ({
            id: card.id ?? index,
            badge: card.badge ?? '',
            isPopular: card.popular ?? false,
            icon: text(card.icon),
            title: text(card.title),
            tagline: text(card.tagline),
            startingAt: text(card.priceLabel),
            currency: 'AED',
            price: card.price.toLocaleString('en-US'),
            featuresHeading: text(pricing.featuresHeading),
            features: card.features.map((feature) => feature.text),
            buttonText: text(pricing.buttonText),
            serviceSlug: loaded(card.service) ? card.service.webName : undefined,
          })),
        } satisfies PricingData)
      : null,
    services: shown(services)
      ? ({
          active: true,
          badge: text(services.badge),
          titlePrefix: text(services.before),
          highlightedTitle: text(services.highlight),
          titleSuffix: services.after ?? '',
          description: text(services.text),
          viewAllButtonText: text(services.buttonText),
          viewAllButtonHref: '/services',
          services: (services.services ?? []).filter(loaded<Service>).map((service, index) => ({
            id: service.id,
            slug: service.webName,
            number: String(index + 1).padStart(2, '0'),
            tag: service.tag ?? '',
            image: url(service.image),
            title: service.title,
            description: service.description ?? '',
            buttonText: text(services.cardButtonText),
          })),
        } satisfies HomeServiceData)
      : null,
    contact: shown(contact)
      ? ({
          active: true,
          badge: text(contact.badge),
          titlePrefix: text(contact.title),
          highlightedTitle: text(contact.highlight),
          description: text(contact.text),
          formTitle: text(contact.formTitle),
          formDescription: text(contact.formText),
          advisorImage: url(contact.picture),
          advisorImageAlt: pictureOf(contact.picture)?.alt,
          advisorStatusText: text(contact.statusText),
          advisorCalloutText: text(contact.calloutText),
          confidentialityText: text(contact.privacyText),
          responseTimeText: text(contact.responseText),
        } satisfies HomeContactData)
      : null,
    testimonials:
      shown(home.testimonials) && testimonials.length > 0
        ? ({
            active: true,
            title: text(home.testimonials.title),
            description: text(home.testimonials.text),
            buttonText: text(home.testimonials.buttonText),
            buttonHref: '/#contact-us',
            testimonials: testimonials.map((item) => ({
              id: item.id,
              name: item.name,
              role: item.role ?? undefined,
              company: item.company ?? undefined,
              image: url(item.picture),
              quote: item.quote,
              rating: Number(item.rating),
              leftPercent: item.place?.fromLeft ?? undefined,
              topPercent: item.place?.fromTop ?? undefined,
            })),
          } satisfies TestimonialsData)
        : null,
    // ADR-0021 C5: no published post, no blog section.
    blog:
      shown(blog) && cards.length > 0
        ? ({
            active: true,
            title: text(blog.title),
            titleHref: '/blog',
            subtitle: text(blog.subtitle),
            viewAllText: text(blog.buttonText),
            viewAllHref: '/blog',
            blogs: cards.map((post) => ({ id: post.webName, title: post.title, excerpt: post.excerpt, image: url(post.image) })),
          } satisfies HomeBlogData)
        : null,
    faq: shown(faq)
      ? ({
          active: true,
          title: text(faq.title),
          subtitle: text(faq.subtitle),
          image: url(faq.picture),
          faqs: (faq.questions ?? []).map((item, index) => ({ id: item.id ?? index, question: item.question, answer: item.answer })),
        } satisfies HomeFaqData)
      : null,
  }
}

export type HomeSections = ReturnType<typeof homeSections>

/** The enquiry form's choices: published main services, then additional ones, each in order. */
export const formChoices = (services: Pick<Service, 'title' | 'webName' | 'type' | 'position'>[]) =>
  (['main', 'additional'] as const).flatMap((type) =>
    services
      .filter((service) => service.type === type)
      .sort((a, b) => a.position - b.position)
      .map((service) => ({ label: service.title, title: service.title, value: service.webName, slug: service.webName })),
  )
