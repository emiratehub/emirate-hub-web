/**
 * `npm run e2e:seed` (ADR-0026 W9). Fills an EMPTY database with a small made-up website, so the browser
 * tests (accessibility on every page) have something to open. Nothing here is real company content.
 * It refuses to run on a database that already has content.
 */
import { loadEnvConfig } from '@next/env'
import { getPayload } from 'payload'
import sharp from 'sharp'

import { refreshAll } from '../../src/cms/refresh'

/** 60 characters of Arabic, for the longest button label we expect (Review Focus 4). */
const ARABIC_60 = 'أرسل طلبك الآن وسيتواصل معك فريق المستشارين لدينا خلال يومين'

const words = (text: string) => ({
  root: {
    type: 'root', version: 1, direction: 'ltr' as const, format: '' as const, indent: 0,
    children: [
      { type: 'heading', tag: 'h2', version: 1, direction: 'ltr', format: '', indent: 0, children: [{ type: 'text', version: 1, text: 'A short heading', format: 0, mode: 'normal', style: '', detail: 0 }] },
      { type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, textStyle: '', children: [{ type: 'text', version: 1, text, format: 0, mode: 'normal', style: '', detail: 0 }] },
    ],
  },
})
const published = { _status: 'published' } as const

const main = async () => {
  loadEnvConfig(process.cwd(), true)
  const { default: config } = await import('../../payload.config')
  const payload = await getPayload({ config })
  if ((await payload.count({ collection: 'services' })).totalDocs > 0) throw new Error('This database already has content. The made-up website goes only into an empty one.')

  // Saves as a made-up admin, as the admin pages do, so Payload's own checks run as usual.
  const admin = await payload.create({ collection: 'users', data: { email: 'seed-admin@example.com', password: `seed-${Date.now()}-only-for-tests`, name: 'Seed Admin', role: 'admin' } })
  const user = { ...admin, collection: 'users' as const }

  const picture = async (alt: string, hue: number, name = `sample-${hue}`) => {
    const data = await sharp({ create: { width: 1200, height: 800, channels: 3, background: { r: 40 + hue, g: 80, b: 140 - hue / 2 } } }).jpeg().toBuffer()
    return (await payload.create({ user, collection: 'media', data: { alt }, file: { data, mimetype: 'image/jpeg', name: `${name}.jpg`, size: data.length } })).id
  }
  const pics = await Promise.all(Array.from({ length: 8 }, (_, i) => picture(`Sample picture ${i + 1}`, i * 20)))
  // REQ-072: the first hero picture has its own phone and tablet pictures.
  const heroPhone = await picture('Sample phone picture', 200, 'hero-phone')
  const heroTablet = await picture('Sample tablet picture', 220, 'hero-tablet')

  const service = (title: string, webName: string, type: 'main' | 'additional' | 'offer', position: number) =>
    payload.create({
      user,
      collection: 'services',
      data: {
        ...published, title, webName, type, position, tag: 'Sample tag', description: `A made-up summary of ${title.toLowerCase()}.`, image: pics[position % 8],
        keyFeatures: [{ text: 'First feature' }, { text: 'Second feature' }],
        // REQ-078: only the first service has overview rows, one of them highlighted.
        overview: position === 1 ? [{ label: 'Sample time', value: '3 to 5 days' }, { label: 'Sample promise', value: 'Sample badge value', highlight: true }, { label: ARABIC_60, value: ARABIC_60 }] : [],
        steps: [{ title: 'Talk to us', description: 'We listen first.' }, { title: 'We prepare', description: 'We do the paperwork.' }, { title: 'Done', description: 'You start trading.' }],
      },
    })
  const setup = await service('Company Setup', 'company-setup', 'main', 1)
  const visas = await service('Visas', 'visas', 'main', 2)
  await service('Accounting Help', 'accounting-help', 'additional', 3)
  const offer = await service('Starter Licence', 'starter-licence', 'offer', 4)
  // #168: the price card's details live on the offer.
  await payload.update({ user, collection: 'services', id: offer.id, data: { card: { tagline: 'For new firms', icon: 'briefcase', priceLabel: 'From', price: 1000, features: [{ text: 'A licence' }], popular: true } } })

  const category = await payload.create({ user, collection: 'categories', data: { title: ARABIC_60, webName: 'guides', position: 1 } })
  // REQ-082: a made-up author, with every box filled.
  const writer = await payload.create({ user, collection: 'authors', data: {
    name: 'Sample Writer', role: 'Sample Role', photo: pics[2], bio: 'A made-up short bio.', linkedIn: 'https://www.linkedin.com/in/sample-writer' } })
  const post = await payload.create({
    user,
    collection: 'posts',
    data: { ...published, title: 'A sample guide', excerpt: 'A made-up post for the browser tests.', image: pics[5], webName: 'a-sample-guide', category: category.id, author: writer.id, publishedOn: '2026-01-15T00:00:00.000Z', content: words('Some sample writing for the test site.'), keyPoints: [{ text: 'One point' }] },
  })
  await payload.create({ user, collection: 'legal-pages', data: { ...published, title: 'Privacy Policy', webName: 'privacy-policy', content: words('Sample privacy text.') } })
  for (const [i, name] of ['Sam Sample', 'Alex Example'].entries())
    await payload.create({ user, collection: 'testimonials', data: { ...published, name, role: 'Founder', company: 'Sample Ltd', quote: 'A made-up kind word.', rating: '5', place: { fromLeft: 20 + i * 40, fromTop: 30 + i * 20 } } })

  await payload.updateGlobal({ user,
    slug: 'company-details',
    data: {
      name: 'Sample Company', legalName: 'Sample Company Services', about: 'A made-up company for the browser tests.', phone: '+971 00 000 0000', whatsapp: '+971000000000', email: 'hello@example.com',
      address: { unit: 'Unit 1', building: 'Sample Tower', area: 'Sample Area, Dubai', country: 'AE' }, mapLink: 'https://maps.google.com/?q=Dubai', mapPlace: 'Dubai',
      hours: [{ days: 'Mon - Fri', opens: '9:00 AM', closes: '6:00 PM' }, { days: 'Sunday', closed: true }], social: [{ platform: 'linkedin', link: 'https://www.linkedin.com/' }],
    },
  })
  await payload.updateGlobal({ user, slug: 'search-tracking', data: { siteName: 'Sample Company', defaultTitle: 'Sample Company | Test site', defaultDescription: 'A made-up website for the browser tests.',
    // REQ-073, REQ-075: made-up search settings.
    titleEnding: 'Sample Company', xAccount: '@samplecompany', googleCode: 'sample-google-code-123', bingCode: 'SAMPLEBING123', keepOut: [{ address: '/sample-hidden' }],
    // REQ-053: made-up tracking IDs, so the browser tests can check nothing loads before Accept.
    tagManager: { on: true, code: 'GTM-TEST1234' }, analytics: { on: true, code: 'G-TEST123456' }, pixel: { on: true, code: '1234567890' } } })
  // REQ-080: a made-up redirect.
  await payload.create({ user, collection: 'redirects', data: { from: '/sample-old-page', to: '/about', permanent: true } })
  // REQ-076, REQ-077: made-up business details, logo and icon.
  await payload.updateGlobal({ user, slug: 'brand', data: { logo: pics[0], footerLogo: pics[0], icon: pics[1] } })
  await payload.updateGlobal({ user, slug: 'search-tracking', data: { business: { type: 'AccountingService', areas: [{ name: 'Sample City' }] } } })
  await payload.updateGlobal({ user, slug: 'company-details', data: { latitude: 25.1, longitude: 55.2, mapPicture: pics[6] } })
  await payload.updateGlobal({ user,
    slug: 'header-footer',
    data: {
      footerText: 'A made-up footer text.', copyright: 'Sample Company.', sameAsMenu: false,
      menu: [{ label: 'Home', page: '/' }, { label: 'About Us', page: '/about' }, { label: 'Services', page: '/services' }, { label: 'Blog', page: '/blog' }],
      quickLinks: [{ label: 'Home', page: '/' }, { label: 'Services', page: '/services' }], footerServices: [setup.id, visas.id],
    },
  })
  await payload.updateGlobal({ user,
    slug: 'home',
    data: {
      ...published,
      hero: { swipeHint: 'Sample swipe hint', before: 'Your business.', highlight: 'Made', subheading: 'A sample subheading.', text: 'Sample banner text.', images: [pics[1], pics[2]], imagesPhone: [heroPhone], imagesTablet: [heroTablet], buttonText: 'Get a quote', service: setup.id },
      pricing: {
        currency: 'SAMPLE-AED', badge: 'Prices', title: 'Sample', highlight: 'prices', text: 'Made-up prices.', featuresHeading: 'Includes', buttonText: 'Choose',
        offers: [offer.id],
      },
      services: { dotLabel: 'Sample service dot', badge: 'Services', before: 'What we', highlight: 'do', text: 'Sample services.', services: [setup.id, visas.id], cardButtonText: 'Read more', buttonText: 'All services' },
      contact: { badge: 'Contact', title: 'Talk to', highlight: 'us', text: 'Sample text.', formTitle: 'Send a message', formText: 'We answer soon.', picture: pics[3], statusText: 'Online', calloutText: 'Call us', privacyText: 'We keep your details private.', responseText: 'Answer within a day' },
      testimonials: { previous: 'Sample previous', next: 'Sample next', title: 'Kind words', text: 'Made-up reviews.', buttonText: 'Contact us' },
      blog: { title: 'Latest posts', subtitle: 'Sample posts.', posts: [post.id], buttonText: 'All posts' },
      faq: { title: 'Questions', subtitle: 'Sample answers.', questions: [{ question: 'Is this real?', answer: 'No, it is made up.' }] },
    },
  })
  await payload.updateGlobal({ user,
    slug: 'about',
    data: {
      ...published,
      hero: { title: 'About', highlight: 'Sample', text: 'Sample about text.', cardTitle: 'A card', cardText: 'Card text.', topLeft: pics[1], bottomLeft: pics[2], topRight: pics[3], bottomRight: pics[4] },
      vision: { title: 'Vision', subtitle: 'Sample.', visionTitle: 'Our vision', visionText: 'Sample vision.', missionTitle: 'Our mission', missionText: 'Sample mission.', first: pics[5], second: pics[6], third: pics[7], fourth: pics[1] },
      location: { mapNote: 'A sample map note.', showMap: 'Sample show map', badge: 'Office', title: 'Find', highlight: 'us', text: 'Sample text.', buttonText: 'Open the map', addressLabel: 'Address', hoursLabel: 'Hours', accessLabel: 'Getting here', accessTitle: 'By metro', accessText: 'Sample directions.' },
    },
  })
  await payload.updateGlobal({ user,
    slug: 'services-page',
    data: {
      ...published,
      hero: { title: 'Our', highlight: 'services', subheading: 'Sample.', text: 'Sample services text.', buttonText: 'Contact us', picture: pics[2] },
      words: { enquireButton: 'Sample enquireButton', detailsButton: 'Sample detailsButton', pictureLabel: 'Sample pictureLabel', backLink: 'Sample backLink', includedLabel: 'Sample includedLabel', stepsHeading: 'Sample stepsHeading', stepsText: 'Sample stepsText', overviewHeading: 'Sample overviewHeading', consultNote: 'Sample consultNote', helpBadge: 'Sample helpBadge', helpTitle: 'Sample helpTitle', helpText: 'Sample helpText', helpButton: 'Sample helpButton', moreBadge: 'Sample moreBadge', moreHeading: 'Sample moreHeading', allServices: 'Sample allServices', detailsLink: 'Sample detailsLink', mainFeaturesHeading: 'Included', mainButtonText: 'View details', additionalFeaturesHeading: 'Also included', additionalButtonText: 'Ask us' },
      additional: { badge: 'More', title: 'Other', highlight: 'help', text: 'Sample text.' },
      faq: { badge: 'FAQ', title: 'Common', highlight: 'questions', text: 'Sample.', searchHint: 'Search questions', noMatch: 'Sample no match', clearSearch: 'Sample clear search', questions: [{ category: 'General', question: 'Is this real?', answer: 'No.' }], helpTitle: 'Need help?', helpText: 'Ask us.', helpButtonText: 'Call', helpWhatsappText: 'WhatsApp' },
      banner: { badge: 'Start', title: 'Ready?', text: 'Sample banner.', buttonText: 'Begin' },
    },
  })
  await payload.updateGlobal({ user, slug: 'blog-page', data: { ...published, words: { allTopics: 'Sample allTopics', minRead: 'Sample minRead', showAll: 'Sample showAll', featured: 'Sample featured', readArticle: ARABIC_60, shareArticle: 'Sample shareArticle', copyLink: 'Sample copyLink', linkCopied: 'Sample linkCopied', copiedNotice: 'Sample copiedNotice', shareThis: 'Sample shareThis', shareLinkedIn: 'Sample shareLinkedIn', shareX: 'Sample shareX', takeaways: 'Sample takeaways', aboutAuthor: 'Sample aboutAuthor', backLink: 'Sample backLink', helpBadge: 'Sample helpBadge', helpTitle: 'Sample helpTitle', helpText: 'Sample helpText', helpPoint1: 'Sample helpPoint1', helpPoint2: 'Sample helpPoint2', helpPoint3: 'Sample helpPoint3', helpButton: 'Sample helpButton', contents: 'Sample contents', allArticles: 'Sample allArticles', noPosts: 'Sample noPosts', noMatchTitle: 'Sample noMatchTitle', noMatchText: 'Sample noMatchText', resetFilters: 'Sample resetFilters', foundBefore: 'Sample foundBefore', foundOne: 'Sample foundOne', foundMany: 'Sample foundMany', topicsHeading: 'Sample topicsHeading', moreBadge: 'Sample moreBadge', moreHeading: 'Sample moreHeading' }, hero: { badge: 'Blog', title: 'Sample', highlight: 'insights', subtitle: 'Sample.', text: 'Made-up posts.' }, highlightedPost: post.id } })

  // REQ-068: writes the saved copy, which also lists the pictures the website may serve (REQ-069).
  // REQ-066: made-up shared wording. The send button is a 60-character Arabic label (Review Focus 4).
  await payload.updateGlobal({ user, slug: 'site-text', data: { ...published,
    header: { openMenu: 'Sample open menu', closeMenu: 'Sample close menu', quickContact: 'Sample quick contact', whatsApp: 'Sample chat', whatsAppHelp: 'Sample chat button', call: 'Sample call' },
    footer: { headOffice: 'Sample office', mapLink: 'Sample map link', quickLinks: 'Sample links', services: 'Sample services heading', hours: 'Sample hours', closed: 'Sample closed', legal: 'Sample legal', social: 'Sample social', instagram: 'Sample Instagram', youtube: 'Sample YouTube', linkedin: 'Sample LinkedIn', facebook: 'Sample Facebook', twitter: 'Sample X' },
    cookieBanner: { title: 'Sample cookies', text: 'A sample cookie question.', reject: 'Reject', accept: 'Accept', settings: 'Sample cookie settings' },
    enquiryForm: { intro: 'A sample form introduction.', service: 'Sample service list', chooseService: 'Sample choose a service', otherBusiness: 'Sample other', name: 'Sample name', email: 'Sample email', countryCode: 'Sample country code', countrySearch: 'Sample country search', noCountry: 'Sample no country', request: 'Sample request', notRobot: 'Sample tick box', submit: ARABIC_60, submitting: 'Sample sending', success: 'Sample sent.', failed: 'Sample failed.',
      problems: { retry: 'Sample retry.', tooMany: 'Sample too many.', duplicate: 'Sample duplicate.', badService: 'Sample bad service.', serviceNeeded: 'Sample service needed.', emailNeeded: 'Sample email needed.', badEmail: 'Sample bad email.', phoneLong: 'Sample phone long.', messageLong: 'Sample message long.', nameLong: 'Sample name long.' } },
<<<<<<< HEAD
    screenReader: { breadcrumb: 'Sample path', home: 'Sample path home', services: 'Sample path services', blog: 'Sample path blog', about: 'Sample path about' },
=======
    screenReader: { breadcrumb: 'Sample path', home: 'Sample path home', services: 'Sample path services', blog: 'Sample path blog' },
>>>>>>> origin/main
    readOut: { zoomIn: 'Sample zoom in', zoomOut: 'Sample zoom out', resetZoom: 'Sample reset zoom', loading: 'Sample loading' },
    notFound: { badge: 'Sample badge', titleStart: 'Sample lost', titleEnd: 'Sample page.', text: 'A sample not-found text.', home: 'Sample home', services: 'Sample services', help: 'Sample help?', helpLink: 'Sample help link' },
  } })
  await refreshAll(payload)
  console.log('Made-up website saved.')
  process.exit(0)
}

main().catch((error: Error) => {
  console.error(error.message, JSON.stringify((error as { data?: unknown }).data ?? ''))
  process.exit(1)
})
