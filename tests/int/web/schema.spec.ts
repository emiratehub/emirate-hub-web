import { existsSync, readdirSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { breadcrumbsFor, businessSchema, openingHours } from '../../../src/web/schema'
import { brandIcons } from '../../../src/web/seo'
import { siteData } from '../../../src/web/site'

const SITE = 'https://example.test'
const picture = (filename: string) => ({ filename, mimeType: 'image/png', alt: filename, width: 512, height: 512, url: `/api/media/file/${filename}` })

const settings = {
  company: {
    name: 'Sample', legalName: 'Sample Company LLC', about: 'We help.', phone: '+971 00 000 0000', email: 'hello@example.test', whatsapp: '+971 00 000 0000',
    address: { unit: 'Unit 1', building: 'Sample Tower', area: 'Sample Area, Dubai', country: 'AE' },
    hours: [
      { days: 'Mon – Fri', opens: '9:00 AM', closes: '6:00 PM' },
      { days: 'Saturday', opens: '10:00 AM', closes: '2:00 PM' },
      { days: 'Sun', closed: true },
    ],
    social: [{ platform: 'linkedin', link: 'https://linkedin.example/sample' }],
    // #174 (Q61): the map position sits with the address.
    latitude: 25.1857,
    longitude: 55.2637,
  },
  searchTracking: {
    siteName: 'Sample Site',
    business: { type: 'AccountingService', areas: [{ name: 'Dubai' }, { name: 'Abu Dhabi' }] },
  },
  brand: { logo: picture('logo.png'), icon: picture('icon.png') },
} as never

describe('business details for Google (REQ-076)', () => {
  it('REQ-076: structured data uses the business type, areas, map position, hours and address', () => {
    const business = businessSchema(settings, SITE)
    expect(business).toMatchObject({
      '@type': 'AccountingService',
      '@id': `${SITE}/#organization`,
      name: 'Sample Company LLC',
      url: SITE,
      logo: `${SITE}/pictures/logo.png`,
      telephone: '+971 00 000 0000',
      email: 'hello@example.test',
      address: { '@type': 'PostalAddress', streetAddress: 'Unit 1, Sample Tower', addressLocality: 'Sample Area, Dubai', addressCountry: 'AE' },
      geo: { '@type': 'GeoCoordinates', latitude: 25.1857, longitude: 55.2637 },
      areaServed: [{ '@type': 'Place', name: 'Dubai' }, { '@type': 'Place', name: 'Abu Dhabi' }],
      sameAs: ['https://linkedin.example/sample'],
    })
    expect(business.openingHoursSpecification).toEqual([
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday'], opens: '10:00', closes: '14:00' },
    ])
  })

  it('REQ-076: without its own details, the business has no map position or areas, and nothing made up', () => {
    const bare = businessSchema({ company: null, searchTracking: null, brand: null } as never, SITE)
    expect(bare).toEqual({ '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': `${SITE}/#organization`, url: SITE })
  })

  it('REQ-076: opening hours read day ranges and 12-hour times, and skip lines they cannot read', () => {
    expect(openingHours([{ days: 'Monday - Thursday', opens: '8:30 am', closes: '12:00 PM' }, { days: 'Holidays', opens: '9:00 AM', closes: '1:00 PM' }])).toEqual([
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '08:30', closes: '12:00' },
    ])
  })

  it('REQ-076: every page has breadcrumbs', () => {
    const path = { home: 'Start', services: 'All services', blog: 'News' }
    const names = (crumbs: ReturnType<typeof breadcrumbsFor>) => crumbs.itemListElement.map((item) => [item.name, item.item])
    expect(names(breadcrumbsFor(SITE, path, []))).toEqual([['Start', `${SITE}/`]])
    expect(names(breadcrumbsFor(SITE, path, [{ name: 'About the company', path: '/about' }]))).toEqual([['Start', `${SITE}/`], ['About the company', `${SITE}/about`]])
    expect(names(breadcrumbsFor(SITE, path, [{ name: path.services, path: '/services' }, { name: 'Banking', path: '/services/banking' }]))).toEqual([
      ['Start', `${SITE}/`], ['All services', `${SITE}/services`], ['Banking', `${SITE}/services/banking`],
    ])
  })
})

describe('logo and browser icon (REQ-077)', () => {
  it('REQ-077: the logo and browser icon follow the Brand page', () => {
    expect(brandIcons(settings)).toEqual({ icon: [{ url: '/pictures/icon.png', type: 'image/png' }], apple: [{ url: '/pictures/icon.png' }] })
    expect(brandIcons({ brand: null } as never)).toBeUndefined()
    const site = siteData({ ...(settings as object), headerFooter: { menu: [], quickLinks: [], footerServices: [], footerText: '', copyright: '', buttonText: '' } } as never, { legalPages: [], hasPosts: false })
    expect(site?.logo?.url).toBe('/pictures/logo.png')
  })

  it('REQ-066: nothing in public/ is shown to visitors', () => {
    expect(existsSync('public') ? readdirSync('public', { recursive: true }) : []).toEqual([])
  })
})
