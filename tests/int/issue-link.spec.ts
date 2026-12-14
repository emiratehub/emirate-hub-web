import { describe, expect, it } from 'vitest'

import { hasIssueLink } from '../../src/issue-link/check'

describe('hasIssueLink', () => {
  it.each(['Closes #12', 'closes #12', 'Fixes #3', 'Closes emiratehub/foundx-crm-backend#4'])(
    'accepts %s',
    (body) => expect(hasIssueLink(body, 'fasluolassery')).toBe(true),
  )
  it.each(['', 'Closes #', 'See #12', '<!-- Closes #12 -->'])('refuses %j', (body) =>
    expect(hasIssueLink(body, 'fasluolassery')).toBe(false),
  )
  it('lets Dependabot through without an issue', () => {
    expect(hasIssueLink('', 'dependabot[bot]')).toBe(true)
  })
  it('does not trust a body that only mentions Dependabot', () => {
    expect(hasIssueLink('from dependabot[bot]', 'someone')).toBe(false)
  })
  it('treats shell code as plain text', () => {
    expect(hasIssueLink('$(exit 1) `id` Closes #12', 'someone')).toBe(true)
  })
})
