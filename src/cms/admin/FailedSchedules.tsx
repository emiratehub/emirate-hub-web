import type { Payload, TypedUser } from 'payload'

import { failedSchedules } from '../failed-schedules'
import { DismissButton } from './DismissButton'

const DUBAI = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' })

/**
 * ADR-0029 Q55: on the admin dashboard, the scheduled publishes and unpublishes that failed, with the item
 * and the reason, until an admin dismisses each one. Admins only; nothing shows when none failed.
 */
export const FailedSchedules = async ({ payload, user }: { payload: Payload; user: TypedUser | null }) => {
  if ((user as { role?: string } | null)?.role !== 'admin') return null
  const failed = await failedSchedules(payload)
  if (failed.length === 0) return null
  return (
    <section
      aria-labelledby="failed-schedules"
      style={{ border: '1px solid var(--theme-warning-500)', borderRadius: 4, padding: '16px 20px', marginBottom: 24 }}
    >
      <h2 id="failed-schedules" style={{ margin: '0 0 4px' }}>
        Schedules that failed
      </h2>
      <p style={{ margin: '0 0 12px', color: 'var(--theme-elevation-600)' }}>
        These didn&apos;t happen. Fix the reason, then schedule them again or do them by hand.
      </p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {failed.map((f) => (
          <li key={f.id} style={{ display: 'flex', gap: 16, alignItems: 'flex-start', padding: '10px 0', borderTop: '1px solid var(--theme-elevation-150)' }}>
            <div style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
              <strong>
                {f.action}: {f.item}
              </strong>
              <div style={{ color: 'var(--theme-elevation-600)' }}>
                Due {DUBAI.format(new Date(f.due))} (Dubai), scheduled by {f.by}
              </div>
              <div>{f.reason}</div>
            </div>
            <DismissButton id={f.id} />
          </li>
        ))}
      </ul>
    </section>
  )
}
