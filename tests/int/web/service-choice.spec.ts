import { describe, expect, it } from 'vitest'

import { baseOptionsFrom, matchService, serviceForLead, withoutRepeats } from '../../../components/common/contact-form/service-choice'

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
    expect(matchService({ slug: 'visa-services' }, base)).toBe('visa-services')
    expect(matchService({ title: 'Visa services' }, base)).toBe('visa-services')
    expect(matchService('banking', base)).toBe('banking')
    expect(matchService({}, base)).toBeNull()
  })

  it('REQ-066 (Q87): a service that is not in the list picks nothing, and no label is made up', () => {
    const base = baseOptionsFrom(services, 'Other')
    expect(matchService({ slug: 'golden-visa', title: 'Golden Visa' }, base)).toBeNull()
    expect(matchService('golden-visa', base)).toBeNull()
    expect(base.map((o) => o.label)).not.toContain('Golden Visa')
  })

  it('REQ-066: the enquiry carries the chosen service\'s name and web name', () => {
    const base = baseOptionsFrom(services, 'Other')
    expect(serviceForLead('banking', base)).toEqual({ service: 'Banking', slug: 'banking' })
  })
})
