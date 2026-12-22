import type { TypedUser } from 'payload'

import { underKeyLimit } from '../oauth/limits'
import { log, refuse, text, type Tool } from './kit'

type Person = Pick<TypedUser, 'role'> & { name?: string | null; email?: string }

/** Whether this person's role may use the tool. */
export const toolAllowed = (tool: Pick<Tool, 'roles'>, user: Person | null | undefined) =>
  Boolean(user?.role) && (!tool.roles || tool.roles.includes(user!.role))

const tools: Tool[] = [
  {
    name: 'myClaudeAccess',
    description:
      'Who you are signed in as on emiratehub.ae and what you may do through Claude. Use it when a tool is missing or refused, or when the person asks what Claude can do on the website.',
    parameters: {},
    handler: async (_args, req) => {
      const user = req.user as Person | null
      log(req, 'myClaudeAccess', 'ok')
      return text({
        signedInAs: user?.name || user?.email,
        role: user?.role,
        canDo:
          user?.role === 'admin'
            ? 'Everything an admin can do in the CMS content, including redirects. Settings stay in the admin.'
            : 'Everything an editor can do in the CMS content. Admin-only changes, redirects and settings stay with an admin.',
        neverThroughClaude: 'Deleting anything for good, uploading pictures, and changing settings, accounts or lead statuses.',
      })
    },
  },
]

/** Every tool, with the role check repeated when it runs, a per-person limit (ADR-0031 P22), and errors as words. */
export const mcpTools: Tool[] = tools.map((tool) => ({
  ...tool,
  handler: async (args, req, extra) => {
    if (!toolAllowed(tool, req.user as Person)) {
      log(req, tool.name, 'refused: role')
      return refuse("Your account can't do this. Ask an admin.")
    }
    if (!underKeyLimit(`tool:${req.user?.id}`, 60, 60 * 1000)) {
      log(req, tool.name, 'refused: limit')
      return refuse('Too many website changes in a minute. Wait a moment and try again.')
    }
    try {
      return await tool.handler(args, req, extra)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      log(req, tool.name, `error: ${message.slice(0, 200)}`)
      return refuse(`The website refused this: ${message.slice(0, 500)}`)
    }
  },
}))

/** The tools this person gets. The plugin offers only those set to true. */
export const toolSwitchesFor = (user: Person): Record<string, boolean> =>
  Object.fromEntries(mcpTools.map((t) => [t.name, toolAllowed(t, user)]))
