import type { BlogPage, Home, Media, Post, Service, Testimonial } from '../../payload-types'
import type { HomeBlogData } from '../../types/home/blog'
import type { HomeContactData } from '../../types/home/contact'
import type { FaqData } from '../../types/service/faq'
import type { HeroData } from '../../types/home/hero'
import type { PricingData } from '../../types/home/pricing'
import type { HomeServiceData } from '../../types/home/service'
import type { TestimonialsData } from '../../types/home/testimonials'
import { enquiryHref } from './enquiry'
import { loaded, shown, text } from './shape'
import { type Picture, pictureOf, screensOf } from './site'

/** The home page's sections, shaped for its components. A section that is switched off is null. */
type HeroPictures = { images?: (string | Media)[] | null; imagesPhone?: (string | Media)[] | null; imagesTablet?: (string | Media)[] | null }
const heroPictures = ({ images, imagesPhone, imagesTablet }: HeroPictures): Picture[] =>
  (images ?? []).flatMap((image, i) => {
    const picture = pictureOf(image, { phone: imagesPhone?.[i] ?? null, tablet: imagesTablet?.[i] ?? null })
    return picture ? [picture] : []
  })

export const homeSections = (home: Home, { posts, testimonials, blogWords }: { posts: Post[]; testimonials: Testimonial[]; blogWords: BlogPage['words'] | null }) => {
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
          // REQ-072: each hero picture with the phone and tablet picture in the same place in their lists.
          backgroundImages: heroPictures(hero),
          buttonText: text(hero.buttonText),
          buttonHref: enquiryHref(offer),
          serviceSlug: offer?.webName,
          serviceTitle: offer?.title,
          swipeHint: text(hero.swipeHint),
        } satisfies HeroData & { serviceTitle?: string })
      : null,
    pricing: shown(pricing)
      ? ({
          active: true,
          badge: text(pricing.badge),
          title: text(pricing.title),
          highlightedTitle: text(pricing.highlight),
          description: text(pricing.text),
          // REQ-011 (#168): each card comes from its offer. One without a price, or not published, is left out.
          cards: (pricing.offers ?? []).filter(loaded<Service>).flatMap((offer) => {
            const card = offer.card
            if (typeof card?.price !== 'number') return []
            return [{
              id: offer.id,
              badge: card.badge ?? '',
              isPopular: card.popular ?? false,
              icon: text(card.icon),
              title: offer.title,
              tagline: text(card.tagline),
              startingAt: text(card.priceLabel),
              currency: text(pricing.currency),
              price: card.price.toLocaleString('en-US'),
              featuresHeading: text(pricing.featuresHeading),
              features: (card.features ?? []).map((feature) => feature.text),
              buttonText: text(pricing.buttonText),
              serviceSlug: offer.webName,
              buttonHref: enquiryHref(offer),
            }]
          }),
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
          dotLabel: text(services.dotLabel),
          services: (services.services ?? []).filter(loaded<Service>).map((service, index) => ({
            id: service.id,
            slug: service.webName,
            number: String(index + 1).padStart(2, '0'),
            tag: service.tag ?? '',
            image: screensOf(service, 'image'),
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
          advisorImage: screensOf(contact, 'picture'),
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
            previousLabel: text(home.testimonials.previous),
            nextLabel: text(home.testimonials.next),
            buttonHref: enquiryHref(),
            testimonials: testimonials.map((item) => ({
              id: item.id,
              name: item.name,
              role: item.role ?? undefined,
              company: item.company ?? undefined,
              image: screensOf(item, 'picture'),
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
            // #198 (Q78): the same link words as the blog list's cards.
            readMore: text(blogWords?.readArticle),
            blogs: cards.map((post) => ({ id: post.webName, title: post.title, excerpt: post.excerpt, image: screensOf(post, 'image') })),
          } satisfies HomeBlogData)
        : null,
    faq: shown(faq)
      ? ({
          active: true,
          // #192 (ADR-0029 Q76): the Services page look, without search, help box or picture.
          sectionHeader: { badge: text(faq.title), titlePrefix: text(faq.subtitle), highlightedTitle: '', description: '', searchPlaceholder: '' },
          helpBox: null,
          items: (faq.questions ?? []).map((item, index) => ({ id: index, number: String(index + 1).padStart(2, '0'), category: '', question: item.question, answer: item.answer })),
        } satisfies FaqData)
      : null,
  }
}

export type HomeSections = ReturnType<typeof homeSections>

/**
 * The enquiry form's choices: published main services, then additional ones, then offers (ADR-0029 Q87),
 * each in order. Every enquiry button names one of these, so the form never makes up a choice.
 */
export const formChoices = (services: Pick<Service, 'title' | 'webName' | 'type' | 'position'>[]) =>
  (['main', 'additional', 'offer'] as const).flatMap((type) =>
    services
      .filter((service) => service.type === type)
      .sort((a, b) => a.position - b.position)
      .map((service) => ({ label: service.title, title: service.title, value: service.webName, slug: service.webName })),
  )
