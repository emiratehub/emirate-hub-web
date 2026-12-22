import type { PayloadRequest } from 'payload'
import { expect, it } from 'vitest'

import { personFor } from '../../../src/cms/action-log/record'

const req = (user: object | null, context: object = {}) => ({ user, context }) as unknown as PayloadRequest

it('REQ-091: a change made through Claude is recorded as the person, marked via Claude', () => {
  const ed = { name: 'Ed', email: 'ed@example.com' }
  expect(personFor(req({ ...ed, _strategy: 'mcp-oauth' }))).toBe('Ed (ed@example.com) via Claude')
  expect(personFor(req({ ...ed, _strategy: 'local-jwt' }))).toBe('Ed (ed@example.com)')
  expect(personFor(req({ ...ed, _strategy: 'mcp-oauth' }, { actingAs: 'Content import' }))).toBe('Content import')
  expect(personFor(req(null))).toBe('System')
})
