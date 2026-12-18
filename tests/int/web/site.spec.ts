import { expect, it } from 'vitest'

import { copyrightLine, siteData } from '../../../src/web/site'

const picture = { url: '/pictures/logo.png', alt: 'Emirate Hub', width: 180, height: 60 }
const company = {
  phone: '+971 50 943 2297',
  whatsapp: '+971 50 943 2297',
  email: 'info@emiratehub.ae',
  address: { unit: '2204, 22nd Floor', building: 'Iris Bay Tower', area: 'Business Bay, Dubai', country: 'United Arab Emirates' },
  mapLink: 'https://maps.example/iris',
  hours: [
    { days: 'Mon – Fri', opens: '9:00 AM', closes: '6:00 PM' },
    { days: 'Sunday', closed: true },
  ],
  social: [{ platform: 'linkedin', link: 'https://www.linkedin.com/company/emiratehub' }],
}
const headerFooter = {
  logo: picture,
  footerLogo: picture,
  menu: [{ label: 'Home', page: '/' }, { label: 'Blogs', page: '/blog' }],
  buttonText: 'Request Consultation',
  footerText: 'About us & more',
  quickLinks: [{ label: 'Blogs', page: '/blog' }, { label: 'About Us', page: '/about' }],
  footerServices: [{ title: 'Banking', webName: 'banking' }, 'an-unpublished-id'],
  copyright: 'Emirate Hub Corporate Services. All rights reserved.',
}
const legal = [{ title: 'Privacy Policy', webName: 'privacy-policy' }]
const site = (hasPosts = true) => siteData({ company, headerFooter, siteText: { footer: { closed: 'Closed' } } } as never, { legalPages: legal as never, hasPosts })

it('REQ-010: the header and footer come from Company details and Header and footer', () => {
  expect(site()).toMatchObject({
    phone: '+971 50 943 2297',
    phoneHref: 'tel:+971509432297',
    whatsappUrl: 'https://wa.me/971509432297',
    address: { firstLine: '2204, 22nd Floor, Iris Bay Tower', secondLine: 'Business Bay, Dubai, United Arab Emirates' },
    hours: [{ days: 'Mon – Fri', text: '9:00 AM – 6:00 PM' }, { days: 'Sunday', text: 'Closed', closed: true }],
    social: [{ platform: 'linkedin', url: 'https://www.linkedin.com/company/emiratehub' }],
    footerText: 'About us & more',
  })
})

it('REQ-010: a footer service that isn\'t published is left out', () => {
  expect(site()?.footerServices).toEqual([{ name: 'Banking', href: '/services/banking' }])
})

it('REQ-014: the footer links only to published legal pages', () => {
  expect(site()?.legal).toEqual([{ name: 'Privacy Policy', href: '/privacy-policy' }])
})

it('ADR-0021 C5: with no published post, the blog leaves the menu and quick links', () => {
  expect(site(false)?.menu.map((link) => link.href)).toEqual(['/'])
  expect(site(false)?.quickLinks.map((link) => link.href)).toEqual(['/about'])
  expect(site(true)?.menu.map((link) => link.href)).toEqual(['/', '/blog'])
})

it('REQ-010 (#174, Q59): the copyright line gets "©" and the current year in front', () => {
  expect(site()?.copyright).toBe('Emirate Hub Corporate Services. All rights reserved.')
  expect(copyrightLine('Emirate Hub Corporate Services. All rights reserved.', 2027)).toBe('© 2027 Emirate Hub Corporate Services. All rights reserved.')
  expect(copyrightLine('', 2027)).toBe('© 2027')
})

it('REQ-010 (#174, Q63): quick links can be the same as the menu', () => {
  const same = siteData({ company, headerFooter: { ...headerFooter, sameAsMenu: true } } as never, { legalPages: [], hasPosts: true })
  expect(same?.quickLinks).toEqual([{ name: 'Home', href: '/' }, { name: 'Blogs', href: '/blog' }])
  const own = siteData({ company, headerFooter: { ...headerFooter, sameAsMenu: false } } as never, { legalPages: [], hasPosts: true })
  expect(own?.quickLinks.map((link) => link.href)).toEqual(['/blog', '/about'])
})

it('REQ-010 (#174, Q62): the footer logo comes from Brand, with its phone picture', () => {
  const pic = (name: string) => ({ url: `http://localhost:3000/api/media/file/${name}`, filename: name, alt: name, width: 10, height: 10 })
  const brand = { footerLogo: pic('footer.png'), footerLogoPhone: pic('footer-phone.png') }
  const data = siteData({ company, headerFooter, brand } as never, { legalPages: [], hasPosts: true })
  expect(data?.footerLogo).toMatchObject({ url: '/pictures/footer.png', phone: { url: '/pictures/footer-phone.png' } })
  expect(siteData({ company, headerFooter } as never, { legalPages: [], hasPosts: true })?.footerLogo).toBeNull()
})

it('REQ-015: with no company details or header and footer saved, there is nothing to show, not old text', () => {
  expect(siteData({ company: null, headerFooter } as never, { legalPages: [], hasPosts: true })).toBeNull()
})

it('REQ-010: a picture from our own library is linked by its path, so the image tool accepts it', async () => {
  const { pictureOf } = await import('../../../src/web/site')
  expect(pictureOf({ url: 'http://localhost:3010/api/media/file/logo.png', filename: 'logo.png', alt: 'Logo', width: 1, height: 1 } as never)?.url).toBe('/pictures/logo.png')
  expect(pictureOf('an-id-not-loaded')).toBeNull()
})
