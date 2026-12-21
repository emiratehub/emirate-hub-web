/**
 * `npm run release:notes -- --notes FILE` (REQ-060, #224, ADR-0030 Q102). Prints `version=v2026.12.22-1` for
 * GITHUB_OUTPUT and writes the notes: the merged PR titles since the last release tag.
 */
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'

import { nextVersion, releaseNotes } from '../../src/release/notes'

const { values } = parseArgs({ options: { notes: { type: 'string' } } })
if (!values.notes) throw new Error('Say where the notes go: --notes FILE')
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const tags = git('tag', '--list', 'v*').split('\n').filter(Boolean)
const version = nextVersion(new Date(), tags)
const last = tags.length ? git('describe', '--tags', '--abbrev=0', '--match', 'v*') : ''
const log = git('log', '--first-parent', '--format=%s%x1f%an', ...(last ? [`${last}..HEAD`] : ['-n', '50']))
const commits = log.split('\n').filter(Boolean).map((line) => {
  const [subject, author] = line.split('\x1f')
  return { subject, author }
})
writeFileSync(values.notes, releaseNotes(version, commits))
console.log(`version=${version}`)
