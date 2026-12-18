import { describe, expect, it } from 'vitest'

import { baseOptionsFrom, matchService, nextCustomOptions, serviceForLead, withoutRepeats } from '../../../components/common/contact-form/service-choice'

const services = [
  { label: 'Visa Services', value: 'visa-services', slug: 'visa-services', title: 'Visa Services' },
  { label: 'Banking', value: 'banking', slug: 'banking', title: 'Banking' },
  { label: 'banking', value: 'banking-2', slug: 'banking-2', title: 'banking' },
]

describe('the enquiry form\'s service list (#205, moved out of ContactForm)', () => {
  it('REQ-066: repeats are left out and "Other business" comes last, in Site text\'s words', () => {
    const options = baseOptionsFrom(services, 'Something else')
    expect(options.map((o) => o.value)).toEqual(['visa-services', 'banking', 'other-business'])
    expect(options.at(-1)?.label).toBe('Something else')
    expect(withoutRepeats([{ label: '', value: '' }])).toEqual([])
  })

  it('REQ-066: a link naming a listed service chooses it, by web name or by title', () => {
    const base = baseOptionsFrom(services, 'Other')
    expect(matchService({ slug: 'visa-services' }, base)?.value).toBe('visa-services')
    expect(matchService({ slug: 'visa-services' }, base)?.add).toBeUndefined()
    expect(matchService({ title: 'Visa services' }, base)?.value).toBe('visa-services')
    expect(matchService('banking', base)?.value).toBe('banking')
    expect(matchService({}, base)).toBeNull()
  })

  it('REQ-066: a service not in the list is added first and chosen, once', () => {
    const base = baseOptionsFrom(services, 'Other')
    const result = matchService({ slug: 'golden-visa', title: 'Golden Visa' }, base)!
    expect(result.value).toBe('golden-visa')
    const once = nextCustomOptions([], result)
    const twice = nextCustomOptions(once, result)
    expect(twice).toEqual([{ label: 'Golden Visa', value: 'golden-visa', slug: 'golden-visa', title: 'Golden Visa' }])
  })

  it('REQ-066: the enquiry carries the chosen service\'s name and web name', () => {
    const base = baseOptionsFrom(services, 'Other')
    expect(serviceForLead('banking', base)).toEqual({ service: 'Banking', slug: 'banking' })
  })
})
