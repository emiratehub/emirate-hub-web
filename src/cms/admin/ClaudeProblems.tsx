import type { Payload, TypedUser } from 'payload'

import { PROBLEM_DAYS, recentProblems } from '../mcp/problems'

const DUBAI = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' })

/**
 * REQ-097 (ADR-0031 Q112): on the admin dashboard, the Claude connector's problems from the last 7 days, with the
 * reason. Admins only; nothing shows when there are none.
 */
export const ClaudeProblems = async ({ payload, user }: { payload: Payload; user: TypedUser | null }) => {
  if ((user as { role?: string } | null)?.role !== 'admin') return null
  const problems = await recentProblems({ payload })
  if (problems.length === 0) return null
  return (
    <section
      aria-labelledby="claude-problems"
      style={{ border: '1px solid var(--theme-warning-500)', borderRadius: 4, padding: '16px 20px', marginBottom: 24 }}
    >
      <h2 id="claude-problems" style={{ margin: '0 0 4px' }}>
        Claude connector problems
      </h2>
      <p style={{ margin: '0 0 12px', color: 'var(--theme-elevation-600)' }}>
        From the last {PROBLEM_DAYS} days, newest first. They clear themselves after {PROBLEM_DAYS} days. A connection revoked for a reused
        sign-in can mean someone else had its key: check Admin → Claude connections.
      </p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {problems.map((p) => (
          <li key={p.id} style={{ padding: '10px 0', borderTop: '1px solid var(--theme-elevation-150)', overflowWrap: 'anywhere' }}>
            <strong>{p.event}</strong>
            <div style={{ color: 'var(--theme-elevation-600)' }}>
              {DUBAI.format(new Date(p.createdAt))} (Dubai){p.person ? `, ${p.person}` : ''}
            </div>
            {p.reason && <div>{p.reason}</div>}
          </li>
        ))}
      </ul>
    </section>
  )
}
