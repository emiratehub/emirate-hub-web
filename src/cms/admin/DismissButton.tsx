'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { dismissFailed } from './dismiss-failed'

/** ADR-0029 Q55: removes one failed schedule from the dashboard list. */
export const DismissButton = ({ id }: { id: string }) => {
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      className="btn btn--style-secondary btn--size-small"
      style={{ margin: 0 }}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await dismissFailed(id)
          router.refresh()
        })
      }
    >
      {pending ? 'Dismissing…' : 'Dismiss'}
    </button>
  )
}
