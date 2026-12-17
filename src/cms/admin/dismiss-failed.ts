'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

import { dismissFailedSchedule } from '../failed-schedules'

/** ADR-0029 Q55: the dashboard's Dismiss button. The signed-in user must be an admin. */
export async function dismissFailed(id: string) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  await dismissFailedSchedule(payload, user, id)
}
