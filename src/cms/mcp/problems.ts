import type { CollectionConfig, PayloadRequest } from 'payload'

import { isAdmin } from '../access'

/**
 * REQ-097 (ADR-0031 Q112): connector problems for the admin dashboard, kept 7 days. Never the content of a request
 * or a change: only what happened, to whom, and the server's own reason.
 */
export const PROBLEM_DAYS = 7

export const mcpProblems: CollectionConfig = {
  slug: 'mcp-problems',
  labels: { singular: 'Claude connector problem', plural: 'Claude connector problems' },
  admin: { hidden: true },
  access: { read: isAdmin, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'event', type: 'text', required: true },
    { name: 'person', type: 'text' },
    { name: 'reason', type: 'text' },
    { name: 'expiresAt', type: 'date', index: true },
  ],
}

/** Saves a problem without ever failing the request it came from, outside its transaction. */
export const recordProblem = async (req: PayloadRequest, event: string, reason?: string, person?: { id?: unknown; name?: unknown; email?: unknown } | null) => {
  try {
    const now = new Date()
    const who = person ?? (req.user as { id?: unknown; name?: unknown; email?: unknown } | null)
    await req.payload.db.create({
      collection: 'mcp-problems',
      data: {
        event: event.slice(0, 200),
        person: who ? String(who.name || who.email || who.id) : undefined,
        reason: reason?.replace(/\s+/g, ' ').slice(0, 300),
        expiresAt: new Date(now.getTime() + PROBLEM_DAYS * 86_400_000).toISOString(),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    })
    // Old ones go as new ones arrive.
    await req.payload.db.deleteMany({ collection: 'mcp-problems', where: { expiresAt: { less_than: now.toISOString() } } })
  } catch (error) {
    req.payload.logger.warn(`[mcp] problem not recorded: ${String(error).slice(0, 200)}`)
  }
}

/** The problems an admin sees, newest first. */
export const recentProblems = async (req: Pick<PayloadRequest, 'payload'>) =>
  (
    await req.payload.find({
      collection: 'mcp-problems',
      where: { expiresAt: { greater_than: new Date().toISOString() } },
      sort: '-createdAt',
      limit: 20,
      depth: 0,
      overrideAccess: true,
    })
  ).docs as { id: string; event: string; person?: string | null; reason?: string | null; createdAt: string }[]
