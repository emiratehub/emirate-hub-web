import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'

import { POST } from '../../../app/api/leads/route'
import { leadProblem } from '../../../lib/api/clientErrors'
import { SITE_TEXT } from '../../../src/import/start-text'

// #198 (ADR-0029 Q81): the form shows Site text's words for why sending failed, never a message from code.
describe('REQ-066 (#198, Q81): why an enquiry failed', () => {
  it('names the reason from the CRM answer', () => {
    expect(leadProblem(502, null)).toBe('retry')
    expect(leadProblem(429, null)).toBe('tooMany')
    expect(leadProblem(409, { message: 'E11000 duplicate key' })).toBe('duplicate')
    expect(leadProblem(400, { errors: ['Invalid email address format'] })).toBe('badEmail')
    expect(leadProblem(400, { message: 'Mongo cast error on objectid' })).toBe('retry')
  })

  it("never passes the CRM's own words on to the visitor", () => {
    expect(leadProblem(400, { message: 'Please call us instead.' })).toBe('failed')
    expect(leadProblem(400, null)).toBe('failed')
  })

  it('every reason has start words for the import', () => {
    const reasons = ['retry', 'tooMany', 'duplicate', 'badService', 'serviceNeeded', 'emailNeeded', 'badEmail', 'phoneLong', 'messageLong', 'nameLong']
    expect(Object.keys(SITE_TEXT.enquiryForm.problems).sort()).toEqual(reasons.sort())
  })

  it('the website answers a refused enquiry with its reason only', async () => {
    const send = (body: object) => POST(new NextRequest('http://localhost/api/leads', { method: 'POST', body: JSON.stringify(body) }))
    const noEmail = await send({ name: 'A', service: 'banking' })
    expect(noEmail.status).toBe(400)
    expect(await noEmail.json()).toEqual({ success: false, problem: 'emailNeeded' })
    expect(await (await send({ name: 'A', email: 'a@b.c' })).json()).toEqual({ success: false, problem: 'serviceNeeded' })
  })
})
