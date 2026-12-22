import { logLine } from '../log'
import type { PayloadRequest } from 'payload'
import type { z } from 'zod'

import type { Role } from '../../access'

export type Result = { content: { type: 'text'; text: string }[]; isError?: boolean }

/** A connector tool. `roles` limits it to some roles; leave it out for everyone with an account. */
export type Tool = {
  name: string
  description: string
  parameters: z.ZodRawShape
  roles?: readonly Role[]
  handler: (args: Record<string, unknown>, req: PayloadRequest, extra: unknown) => Promise<Result>
}

export const text = (value: unknown): Result => ({
  content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
})
export const refuse = (reason: string): Result => ({ content: [{ type: 'text', text: reason }], isError: true })

/** ADR-0031 P21: one log line per tool call (person, tool, item, result). Never the content. */
export const log = (req: PayloadRequest, tool: string, result: string, id?: string | number) =>
  req.payload.logger.info(logLine('tool', { tool, user: req.user?.id, item: id, result }))

/** Local API options that keep access rules on, as the signed-in person (ADR-0031 P16). */
export const asUser = (req: PayloadRequest) => ({ overrideAccess: false, user: req.user, req }) as const
