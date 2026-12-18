import { expect, it } from 'vitest'

import { aboutSections } from '../../../src/web/about'
import { relatedServices, serviceDetail, servicePageFor, servicesSections } from '../../../src/web/services'

const pic = (name: string) => ({ url: `http://localhost:3000/api/media/file/${name}`, filename: name, alt: name, width: 10, height: 10 })
const service = (webName: string, type: string, position: number, extra = {}) =>
  ({ id: webName, title: webName.toUpperCase(), webName, type, position, tag: 'TAG', description: 'D', image: pic(`${webName}.jpg`), keyFeatures: [{ text: 'One' }], ...extra }) as never
const banking = service('banking', 'main', 2, { overview: [{ label: 'Turnaround', value: '3 days' }, { label: 'Compliance', value: 'Checked', highlight: true }], steps: [{ title: 'Ask', description: 'We talk' }, { title: 'Get', description: 'Done' }] })
const services = [service('setup', 'main', 1), banking, service('golden-visa', 'main', 3), service('tax', 'main', 4), service('pro', 'additional', 1), service('licence-deal', 'offer', 1)]
import { SERVICE_WORDS } from '../../../src/import/start-text'

const words = { ...SERVICE_WORDS, mainFeaturesHeading: 'Key Highlights:', mainButtonText: 'LEARN MORE', additionalFeaturesHeading: 'Includes:', additionalButtonText: 'ENQUIRE SERVICE' }
const page = {
  hero: { shown: true, title: 'Services for ', highlight: 'growth', subheading: 'S', text: 'T', buttonText: 'TALK', picture: pic('hero.jpg') },
  words,
  additional: { shown: true, badge: 'MORE', title: 'Also ', highlight: 'this', text: 'T' },
  faq: { shown: true, badge: 'FAQ', title: 'Ask ', highlight: 'us', text: 'T', searchHint: 'Search', noMatch: 'None for', clearSearch: 'Clear', questions: [{ category: 'Visas', question: 'How long & why?', answer: 'It "depends" — تعتمد' }], helpTitle: 'Help', helpText: 'H', helpButtonText: 'CALL', helpWhatsappText: 'CHAT' },
  banner: { shown: false, title: 'Hidden' },
}
const company = { whatsapp: '+971 50 000 0000', address: { unit: '2204', building: 'Tower', area: 'Bay', country: 'UAE' }, mapPlace: 'Tower, Bay, Dubai', mapLink: 'https://maps.example/x', hours: [{ days: 'Mon – Fri', opens: '9:00 AM', closes: '6:00 PM' }, { days: 'Sun', closed: true }] } as never
const sections = () => servicesSections(page as never, services, company)

it('REQ-009: a switched-off section of the services page is left out', () => {
  expect(sections().cta).toBeNull()
})

it('REQ-010: main services list in their order, numbered, linking to their own page', () => {
  expect(sections().list.map((s) => [s.number, s.id, s.featuresHeading, s.buttonText, s.buttonHref])).toEqual([
    ['01', 'setup', 'Key Highlights:', 'LEARN MORE', '/services/setup'],
    ['02', 'banking', 'Key Highlights:', 'LEARN MORE', '/services/banking'],
    ['03', 'golden-visa', 'Key Highlights:', 'LEARN MORE', '/services/golden-visa'],
    ['04', 'tax', 'Key Highlights:', 'LEARN MORE', '/services/tax'],
  ])
  expect(sections().list[1]).toMatchObject({ image: { url: '/pictures/banking.jpg' }, keyFeatures: ['One'] })
})

it('REQ-010: additional services show under their own heading, and offers are never listed', () => {
  expect(sections().additional?.services.map((s) => [s.number, s.id, s.featuresHeading, s.buttonText])).toEqual([['01', 'pro', 'Includes:', 'ENQUIRE SERVICE']])
  expect(JSON.stringify(sections())).not.toContain('licence-deal')
})

it('REQ-010: questions keep their text, and the help box chats on the company WhatsApp', () => {
  expect(sections().faq?.items).toEqual([{ id: 0, number: '01', category: 'Visas', question: 'How long & why?', answer: 'It "depends" — تعتمد' }])
  expect(sections().faq?.helpBox).toMatchObject({ title: 'Help', whatsappText: 'CHAT', whatsappHref: 'https://wa.me/971500000000' })
  // #198 (Q78): the search's no-results words come from the page.
  expect(sections().faq?.sectionHeader).toMatchObject({ noMatch: 'None for', clearSearch: 'Clear' })
})

it('REQ-010: only main and additional services have their own page; offers and missing ones do not', () => {
  expect(servicePageFor(banking)).toBe(banking)
  expect(servicePageFor(services[4])).toBe(services[4])
  expect(servicePageFor(services[5])).toBeNull()
  expect(servicePageFor(null)).toBeNull()
})

it('REQ-010, REQ-078: a service page shows its overview rows as entered, numbered steps, and three other main services', () => {
  expect(serviceDetail(banking, words)).toMatchObject({
    id: 'banking', title: 'BANKING',
    overview: [{ label: 'Turnaround', value: '3 days', highlight: false }, { label: 'Compliance', value: 'Checked', highlight: true }], featuresHeading: 'Key Highlights:', buttonText: 'LEARN MORE',
    steps: [{ step: '01', title: 'Ask', description: 'We talk' }, { step: '02', title: 'Get', description: 'Done' }],
  })
  expect(relatedServices(banking, services, words).map((s) => s.id)).toEqual(['setup', 'golden-visa', 'tax'])
})

it('REQ-015, REQ-078: a service with no overview rows or steps shows nothing in their place, not built-in wording', () => {
  expect(serviceDetail(services[0], words)).toMatchObject({ overview: [], steps: [] })
})

const about = {
  hero: { shown: true, title: 'About ', highlight: 'us', text: 'T', cardTitle: 'Card', cardText: 'C', topLeft: pic('a.jpg'), bottomLeft: 'unloaded', topRight: pic('b.jpg'), bottomRight: pic('c.jpg') },
  vision: { shown: false },
  location: { shown: true, badge: 'FIND US', title: 'Our ', highlight: 'office', text: 'T', buttonText: 'OPEN MAP', addressLabel: 'HEAD OFFICE', hoursLabel: 'HOURS', accessLabel: 'ACCESS', accessTitle: 'Parking', accessText: 'Free' },
}

it('REQ-009: a switched-off section of the About page is left out', () => {
  expect(aboutSections(about as never, company).vision).toBeNull()
})

it('REQ-010: the About page office card and map come from Company details', () => {
  const { location } = aboutSections(about as never, company, 'Closed')
  expect(location?.cards.headOffice).toEqual({ badge: 'HEAD OFFICE', unit: '2204', building: 'Tower', location: 'Bay, UAE' })
  expect(location?.cards.workingHours.schedule).toEqual([{ days: 'Mon – Fri', hours: '9:00 AM – 6:00 PM' }, { days: 'Sun', hours: 'Closed', isClosed: true }])
  expect(location?.googleMapsUrl).toBe('https://maps.example/x')
  expect(location?.mapEmbedUrl).toBe('https://maps.google.com/maps?q=Tower%2C%20Bay%2C%20Dubai&z={zoom}&output=embed')
})

it('REQ-053 (#193, Q77): the map picture from Company details goes to the About page, and is empty without one', () => {
  expect(aboutSections(about as never, { ...(company as object), mapPicture: pic('map.png') } as never).location?.mapPicture).toMatchObject({ alt: 'map.png' })
  expect(aboutSections(about as never, company).location?.mapPicture).toBeNull()
})

it('REQ-010: About pictures keep their descriptions, and a missing one is empty', () => {
  const { hero } = aboutSections(about as never, company)
  expect(hero?.images.topLeft).toMatchObject({ url: '/pictures/a.jpg', alt: 'a.jpg' })
  expect(hero?.images.bottomLeft).toBeNull()
})

it('REQ-015: the services and About pages keep no page content in code', async () => {
  const { readFileSync, readdirSync } = await import('node:fs')
  const files = [
    ...readdirSync('components/services').map((f) => `components/services/${f}`),
    ...readdirSync('components/about').map((f) => `components/about/${f}`),
    'app/(site)/services/page.tsx',
    'app/(site)/services/[id]/page.tsx',
    'app/(site)/about/page.tsx',
  ]
  const kept = files.filter((f) => /from ["']@\/data\/|getServiceById|getRelatedServices/.test(readFileSync(f, 'utf8')))
  expect(kept).toEqual([])
})

it('REQ-023: an additional service\'s own page uses the additional wording, as on the old site', () => {
  expect(serviceDetail(services[4], words)).toMatchObject({ featuresHeading: 'Includes:', buttonText: 'ENQUIRE SERVICE' })
})
