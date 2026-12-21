/** REQ-060 (#224, ADR-0030 Q102): release numbers and notes. */

const TAG = /^v(\d{4}\.\d{2}\.\d{2})-(\d+)$/

/** The date in Dubai, as 2026.12.22. */
const dubaiDay = (when: Date) => {
  const part = (type: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', [type]: type === 'year' ? 'numeric' : '2-digit' }).format(when)
  return `${part('year')}.${part('month')}.${part('day')}`
}

/** The next release number for that day: the date in Dubai and one more than the day's highest count. */
export const nextVersion = (when: Date, tags: string[]) => {
  const day = dubaiDay(when)
  const counts = tags.map((tag) => TAG.exec(tag)).filter((match) => match?.[1] === day).map((match) => Number(match![2]))
  return `v${day}-${Math.max(0, ...counts) + 1}`
}

type Commit = { subject: string; author: string }

/** The merged PR titles since the last release, newest first (as git log gives them). Dependabot's are counted, not listed. */
export const releaseNotes = (version: string, commits: Commit[]) => {
  const merged = commits.filter((commit) => /\(#\d+\)$/.test(commit.subject))
  const bots = merged.filter((commit) => /dependabot/i.test(commit.author))
  const listed = merged.filter((commit) => !bots.includes(commit))
  const lines = [`## ${version}`, '']
  if (!merged.length) return [...lines, 'No changes since the last release: the same code, built again.', ''].join('\n')
  lines.push(...listed.map((commit) => `- ${commit.subject}`), '')
  if (bots.length) lines.push(`${bots.length} update${bots.length === 1 ? '' : 's'} from Dependabot left out.`, '')
  return lines.join('\n')
}
