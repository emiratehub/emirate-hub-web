import { expect, it } from 'vitest'

import { nextVersion, releaseNotes } from '../../../src/release/notes'

it('REQ-060 (#224, Q102): the third release on 22 December 2026 is v2026.12.22-3', () => {
  const tags = ['v2026.12.21-1', 'v2026.12.22-1', 'v2026.12.22-2', 'v2025.12.22-7', 'not-a-release']
  expect(nextVersion(new Date('2026-12-22T09:00:00+04:00'), tags)).toBe('v2026.12.22-3')
  expect(nextVersion(new Date('2026-12-23T09:00:00+04:00'), tags)).toBe('v2026.12.23-1')
})

it('REQ-060 (#224, Q102): the date is Dubai time, so 1 a.m. in Dubai is already the next day', () => {
  expect(nextVersion(new Date('2026-12-22T21:30:00Z'), [])).toBe('v2026.12.23-1')
})

it('REQ-060 (#224, Q102): counts go past 9 by number, not by text', () => {
  const tags = Array.from({ length: 10 }, (_, i) => `v2026.12.22-${i + 1}`)
  expect(nextVersion(new Date('2026-12-22T09:00:00+04:00'), tags)).toBe('v2026.12.22-11')
})

it('REQ-060 (#224, Q102): notes list the merged PR titles since the last release tag, newest first, without Dependabot noise', () => {
  const commits = [
    { subject: 'feat(web): /api/health for the deploy check (#231)', author: 'fasluolassery' },
    { subject: 'chore(deps): bump next from 16.5.1 to 16.5.2 (#240)', author: 'dependabot[bot]' },
    { subject: 'fix(cms): a picture keeps its focus point (#229)', author: 'fasluolassery' },
    { subject: 'Merge branch main into feat/x', author: 'fasluolassery' },
  ]
  expect(releaseNotes('v2026.12.22-3', commits)).toBe(
    [
      '## v2026.12.22-3',
      '',
      '- feat(web): /api/health for the deploy check (#231)',
      '- fix(cms): a picture keeps its focus point (#229)',
      '',
      '1 update from Dependabot left out.',
      '',
    ].join('\n'),
  )
})

it('REQ-060 (#224): notes for a release with nothing new say so', () => {
  expect(releaseNotes('v2026.12.22-1', [])).toBe('## v2026.12.22-1\n\nNo changes since the last release: the same code, built again.\n')
})
