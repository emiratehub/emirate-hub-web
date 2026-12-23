import type { TypedUser } from 'payload'

import { underKeyLimit } from '../oauth/limits'
import { recordProblem } from '../problems'
import { checkTools } from './check'
import { contentTools } from './content'
import { log, refuse, text, type Tool } from './kit'
import { previewTools } from './preview'
import { publishingTools } from './publishing'
import { settingsTools } from './settings'
import { versionTools } from './versions'

type Person = Pick<TypedUser, 'role'> & { name?: string | null; email?: string; claudeAccess?: boolean | null }

/** REQ-087: the account's Claude access switch. Accounts saved before it existed count as on. */
export const hasClaudeAccess = (user: Person | null | undefined) => Boolean(user?.role) && user?.claudeAccess !== false

/** Whether this person's role may use the tool. */
export const toolAllowed = (tool: Pick<Tool, 'roles'> & { name?: string }, user: Person | null | undefined) => {
  if (!user?.role) return false
  // With Claude access off, only the tool that explains why.
  if (!hasClaudeAccess(user)) return tool.name === 'myClaudeAccess'
  return !tool.roles || tool.roles.includes(user.role)
}

const tools: Tool[] = [
  {
    name: 'myClaudeAccess',
    description:
      'Who you are signed in as on emiratehub.ae and what you may do through Claude. Use it when a tool is missing or refused, or when the person asks what Claude can do on the website.',
    parameters: {},
    handler: async (_args, req) => {
      const user = req.user as Person | null
      log(req, 'myClaudeAccess', 'ok')
      if (!hasClaudeAccess(user))
        return text({
          signedInAs: user?.name || user?.email,
          claudeAccess: 'off',
          howToChange: 'An admin can switch it on in Admin → Accounts → (your account) → Claude access.',
        })
      return text({
        signedInAs: user?.name || user?.email,
        role: user?.role,
        canDo:
          user?.role === 'admin'
            ? 'Everything an admin can do in the CMS content, including redirects, and the settings pages (Brand, Company details, Header and footer, Search and tracking) except the tracking IDs and the Google ownership code. Removing a redirect stays in the admin.'
            : 'Everything an editor can do in the CMS content. Admin-only changes, redirects and settings stay with an admin.',
        neverThroughClaude: 'Deleting anything for good, removing a redirect, uploading pictures, changing the tracking IDs, accounts or lead statuses.',
      })
    },
  },
  ...contentTools,
  ...publishingTools,
  ...settingsTools,
  ...versionTools,
  ...previewTools,
  ...checkTools,
]

/** Every tool, with the role check repeated when it runs, a per-person limit (ADR-0031 P22), and errors as words. */
export const mcpTools: Tool[] = tools.map((tool) => ({
  ...tool,
  handler: async (args, req, extra) => {
    if (!toolAllowed(tool, req.user as Person)) {
      log(req, tool.name, 'refused: access')
      return refuse(hasClaudeAccess(req.user as Person) ? "Your account can't do this. Ask an admin." : 'Claude access is off for your account. Ask an admin.')
    }
    if (!underKeyLimit(`tool:${req.user?.id}`, 60, 60 * 1000)) {
      log(req, tool.name, 'refused: limit')
      await recordProblem(req, 'Too many actions in a minute', `Tool ${tool.name}: more than 60 in a minute.`)
      return refuse('Too many website changes in a minute. Wait a moment and try again.')
    }
    try {
      return await tool.handler(args, req, extra)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      log(req, tool.name, `error: ${message.slice(0, 200)}`)
      // A refusal for a reason the person can fix (a check, a right, a missing item) is normal; anything else is a problem.
      const status = (error as { status?: number }).status
      if (!status || status >= 500) await recordProblem(req, `Tool ${tool.name} failed`, message)
      // A save that fails its checks lists each field, so Claude can fix them in one go.
      const fields = (error as { data?: { errors?: { path?: string; message?: string }[] } }).data?.errors
      if (fields?.length)
        return refuse(`The website refused this. Fix these fields: ${fields.map((f) => `${f.path}: ${f.message}`).join('; ').slice(0, 1500)}`)
      return refuse(`The website refused this: ${message.slice(0, 500)}`)
    }
  },
}))

/** The tools this person gets. The plugin offers only those set to true. */
export const toolSwitchesFor = (user: Person): Record<string, boolean> =>
  Object.fromEntries(mcpTools.map((t) => [t.name, toolAllowed(t, user)]))
