import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { aboutSections } from '../../../src/web/about'
import { enquiryHref } from '../../../src/web/enquiry'
import { serviceDetail, servicesSections } from '../../../src/web/services'

// #199: the components show what the content gives them; nothing is decided or filled in by them.
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) ? [path] : []
  })

it('REQ-067 (#199): the enquiry link is made in one place, asking about a service when one is given', () => {
  expect(enquiryHref()).toBe('/#contact-us')
  expect(enquiryHref({ webName: 'golden-visa', title: 'Family & Golden Visa' })).toBe('/?slug=golden-visa&service=Family%20%26%20Golden%20Visa#contact-us')
  const built = ['components', 'src/web'].flatMap(files).filter((path) => !path.endsWith('enquiry.ts') && /contact-us['"`]|#contact-us/.test(readFileSync(path, 'utf8')))
  expect(built).toEqual([])
})

it('REQ-067 (#199): service pages and lists ask about their own service', () => {
  const service = { id: 'b', webName: 'banking', title: 'Banking', type: 'main', position: 1, keyFeatures: [], steps: [], overview: [] } as never
  const words = { mainFeaturesHeading: '', mainButtonText: '' } as never
  expect(serviceDetail(service, words).enquiryHref).toBe('/?slug=banking&service=Banking#contact-us')
})

it('REQ-066 (#199): the Services and About breadcrumbs take their words from Site text', () => {
  const path = { breadcrumb: 'P', home: 'Start', services: 'All services', blog: 'B', about: 'Who we are' }
  const services = servicesSections({ hero: { shown: true }, words: {} } as never, [], null, path)
  expect(services.hero?.breadcrumb).toEqual({ parentLabel: 'Start', parentHref: '/', label: 'All services' })
  expect(aboutSections({ hero: { shown: true } } as never, null, '', path).hero?.breadcrumb).toEqual({ parentLabel: 'Start', parentHref: '/', label: 'Who we are' })
})

it('REQ-066 (#199, ADR-0011): components take no colour settings; colours come from the brand', () => {
  const colours = files('types').flatMap((path) => (readFileSync(path, 'utf8').match(/\b\w+(Color|Bg|Border)\??:/g) ?? []).map((m) => `${path} ${m}`))
  expect(colours).toEqual([])
})

it('REQ-066 (#199, Q85): the phone-code flags come from our own site, one for every country', async () => {
  const { ALL_COUNTRIES } = await import('../../../lib/countries')
  const missing = ALL_COUNTRIES.filter(({ code }) => !statSync(`assets/flags/${code.toLowerCase()}.png`, { throwIfNoEntry: false }))
  expect(missing).toEqual([])
  expect(files('components').filter((path) => /flagcdn/.test(readFileSync(path, 'utf8')))).toEqual([])
})

it('REQ-066 (#199, Q86): the website serves a flag, and nothing else, from /flags', async () => {
  const { GET } = await import('../../../app/(site)/flags/[file]/route')
  const ask = (file: string) => GET(new Request(`http://localhost/flags/${file}`), { params: Promise.resolve({ file }) })
  const flag = await ask('ae.png')
  expect(flag.status).toBe(200)
  expect(flag.headers.get('content-type')).toBe('image/png')
  for (const file of ['zz.png', '../../package.json', 'ae.svg']) expect((await ask(file)).status, file).toBe(404)
})
