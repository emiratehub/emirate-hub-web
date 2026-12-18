import { expect, it } from 'vitest'

import { formChoices, homeSections } from '../../../src/web/home'

const pic = (name: string) => ({ url: `http://localhost:3000/api/media/file/${name}`, filename: name, alt: name, width: 10, height: 10 })
const offer = { title: 'UAE Business License', webName: 'uae-business-license', type: 'offer', position: 1 }
const banking = { id: 's1', title: 'Banking', webName: 'banking', type: 'main', position: 4, tag: 'BANKS', description: 'Open an account & more', image: pic('bank.jpg') }
const post = { id: 'p1', title: 'Setting up', excerpt: 'How it works', webName: 'setting-up', image: pic('post.jpg') }
const home = {
  hero: { shown: true, before: 'Your business.', highlight: 'The Emirates way.', highlightBold: 'Emirates', subheading: 'Sub', text: 'Text', images: [pic('a.jpg'), 'unloaded-id'], buttonText: 'Get a free quote', service: offer },
  pricing: {
    currency: 'AED',
    shown: true, badge: 'PRICES', title: 'Simple', highlight: 'pricing', text: 'T', featuresHeading: "What's included:", buttonText: 'ENQUIRE NOW',
    // #168: the card's details live on the offer. One offer has no price and one isn't published.
    offers: [
      { ...offer, id: 'o1', title: 'Business License', webName: 'business-license', card: { tagline: 'Fast', icon: 'briefcase', priceLabel: 'Starting at', price: 12500, features: [{ text: 'Licence' }], popular: true, badge: 'BEST VALUE' } },
      { ...offer, id: 'o2', title: 'No price yet', webName: 'no-price-yet', card: { features: [] } },
      'unpublished-offer-id',
    ],
  },
  services: { shown: true, badge: 'B', before: 'Our', highlight: 'services', text: 'T', services: [banking, 'unpublished-id'], cardButtonText: 'LEARN MORE', buttonText: 'ALL SERVICES' },
  contact: { shown: false, title: 'Hidden' },
  testimonials: { shown: true, title: 'Clients', text: 'T', buttonText: 'Book Now' },
  blog: { shown: true, title: 'Blog', subtitle: 'News', posts: [], buttonText: 'All posts' },
  faq: { shown: true, title: 'FAQ', subtitle: 'Ask', picture: pic('faq.jpg'), questions: [{ question: 'Cost & time?', answer: 'It "depends" — تعتمد' }] },
}
const testimonial = { id: 't1', name: 'Irfan', role: 'Founder', company: 'Foods', quote: 'Great', rating: '5', picture: pic('irfan.jpg'), place: { fromLeft: 10, fromTop: 20 } }
const sections = (posts = [post]) => homeSections(home as never, { posts: posts as never, testimonials: [testimonial] as never, blogWords: { readArticle: "Read Article" } as never })

it('REQ-009: a switched-off section is left out of the page', () => {
  expect(sections().contact).toBeNull()
})

it('REQ-010: the top banner shows its heading and pictures, and its button asks about its offer', () => {
  expect(sections().hero).toMatchObject({
    heading: { prefix: 'Your business.', highlightedText: 'The Emirates way.', highlightedBoldKeyword: 'Emirates' },
    backgroundImages: [expect.objectContaining({ url: '/pictures/a.jpg' })],
    serviceSlug: 'uae-business-license',
    serviceTitle: 'UAE Business License',
  })
})

it('REQ-010, REQ-066: price cards carry their price, the currency from Payload, and their own offer', () => {
  expect(sections().pricing?.cards[0]).toMatchObject({ title: 'Business License', price: '12,500', currency: 'AED', startingAt: 'Starting at', serviceSlug: 'business-license', isPopular: true, features: ['Licence'] })
})

it('REQ-011 (#168): each price card comes from its offer; one with no price or not published is left out', () => {
  expect(sections().pricing?.cards).toEqual([
    expect.objectContaining({ id: 'o1', title: 'Business License', tagline: 'Fast', icon: 'briefcase', badge: 'BEST VALUE', buttonText: 'ENQUIRE NOW', featuresHeading: "What's included:" }),
  ])
})

it('REQ-010: a picked service that isn\'t published is left out, and the rest keep their numbers', () => {
  expect(sections().services?.services).toEqual([expect.objectContaining({ slug: 'banking', number: '01', image: expect.objectContaining({ url: '/pictures/bank.jpg' }) })])
})

it('REQ-010: with no posts picked the blog shows the newest, and with none published it is left out (ADR-0021 C5)', () => {
  expect(sections().blog?.blogs).toEqual([expect.objectContaining({ id: 'setting-up', title: 'Setting up' })])
  expect(sections([]).blog).toBeNull()
  // #198 (Q78): the cards' link says what the blog list's cards say.
  expect(sections().blog?.readMore).toBe('Read Article')
})

it('REQ-010: testimonials and questions keep their text exactly, including quotes and Arabic', () => {
  expect(sections().testimonials?.testimonials?.[0]).toMatchObject({ name: 'Irfan', rating: 5, leftPercent: 10, topPercent: 20 })
  expect(sections().faq?.items?.[0].answer).toBe('It "depends" — تعتمد')
})

it('REQ-010 (Q87): the form lists published main services, then additional ones, then offers', () => {
  const services = [
    { title: 'Tax', webName: 'tax-readiness', type: 'additional', position: 1 },
    banking,
    offer,
    { title: 'Visa', webName: 'visa-services', type: 'main', position: 2 },
  ]
  expect(formChoices(services as never).map((choice) => choice.slug)).toEqual(['visa-services', 'banking', 'tax-readiness', 'uae-business-license'])
})

it('REQ-015: an empty field shows nothing, not built-in wording', () => {
  const bare = homeSections({ hero: { shown: true }, faq: { shown: true } } as never, { posts: [], testimonials: [], blogWords: null })
  expect(bare.hero).toMatchObject({ subheading: '', description: '', buttonText: '' })
  expect(bare.faq?.items ?? []).toEqual([])
})

it('REQ-015: the home page keeps no page content in code', async () => {
  const { readFileSync, readdirSync } = await import('node:fs')
  const files = [
    ...readdirSync('components/home').map((f) => `components/home/${f}`),
    'components/common/ContactForm.tsx',
    'app/(site)/page.tsx',
  ]
  const kept = files.filter((f) => /from ["']@\/data\//.test(readFileSync(f, 'utf8')))
  expect(kept).toEqual([])
})

it('REQ-066 (#192, Q76): the home questions use the Services page look, with no search, help box or picture', () => {
  const faq = sections().faq
  expect(faq?.sectionHeader).toEqual({ badge: 'FAQ', titlePrefix: 'Ask', highlightedTitle: '', description: '', searchPlaceholder: '' })
  expect(faq?.helpBox).toBeNull()
  expect(faq?.items).toEqual([{ id: 0, number: '01', category: '', question: 'Cost & time?', answer: 'It "depends" — تعتمد' }])
  expect(JSON.stringify(faq)).not.toContain('faq.jpg')
})
