import { APIError, type CollectionConfig, type PayloadRequest } from 'payload'

import { isAdmin, isAdminField, isAdminOrSelf } from '../access'
import { checkPassword } from '../password'

const SEVEN_DAYS = 7 * 24 * 60 * 60
const FIFTEEN_MINUTES = 15 * 60 * 1000

/**
 * REQ-005: stops a change that would leave nobody in charge, even when several happen at once.
 *
 * - One request changing many accounts: `leaving` lists those on their way out, so they don't
 *   count as someone who stays.
 * - Two requests at the same moment: each one also writes to the admin who stays. If the other
 *   request is removing that admin, the database refuses one of them.
 */
const keepAnotherAdmin = async (req: PayloadRequest, id: number | string) => {
  const leaving = (req.context.leavingAdmins ??= new Set()) as Set<number | string>
  leaving.add(id)
  const { docs } = await req.payload.find({
    collection: 'users',
    where: { and: [{ role: { equals: 'admin' } }, { id: { not_in: [...leaving] } }] },
    limit: 1,
    depth: 0,
    pagination: false,
    req,
  })
  if (docs.length === 0) {
    leaving.delete(id)
    throw new APIError('This is the only admin. Make someone else an admin first.', 400)
  }
  await req.payload.db.updateOne({
    collection: 'users',
    id: docs[0].id,
    data: { updatedAt: new Date().toISOString() },
    req,
  })
}

type Account = { id: string; updatedAt?: string }

/**
 * Signing in reads the account, checks the password, then saves the whole account again. A change
 * in between, such as losing the admin role, would be undone. So the account is read before and
 * after, outside the sign-in's own transaction, and a sign-in that overlaps a change is refused.
 */
const readAccount = ({ payload }: PayloadRequest, { email }: { email?: unknown }) =>
  typeof email === 'string'
    ? payload.db.findOne<Account>({
        collection: 'users',
        where: { email: { equals: email.trim().toLowerCase() } },
      })
    : null

export const users = ({ secureCookies }: { secureCookies: boolean }): CollectionConfig => ({
  slug: 'users',
  labels: { singular: 'Account', plural: 'Accounts' },
  admin: {
    group: 'Admin',
    useAsTitle: 'name',
    listSearchableFields: ['name', 'email'],
    defaultColumns: ['name', 'email', 'role'],
    description: 'People who can sign in here. These are separate from CRM accounts.',
  },
  auth: {
    tokenExpiration: SEVEN_DAYS, // ADR-0023 P3
    maxLoginAttempts: 5, // ADR-0023 P2
    lockTime: FIFTEEN_MINUTES,
    cookies: { secure: secureCookies, sameSite: 'Lax' },
  },
  access: {
    admin: ({ req }) => Boolean(req.user),
    create: isAdmin,
    read: isAdminOrSelf,
    update: isAdminOrSelf,
    delete: isAdmin,
    unlock: isAdmin,
  },
  endpoints: [
    {
      // ADR-0023 P4: replaces Payload's own version, which lets whoever gets there first become admin.
      path: '/first-register',
      method: 'post',
      handler: () => {
        throw new APIError(
          'Make the first account with "npm run create-admin" instead.',
          403,
          null,
          true,
        )
      },
    },
    {
      // ADR-0023 P5: there is no email service yet, so a reset email would never arrive.
      path: '/forgot-password',
      method: 'post',
      handler: () => {
        throw new APIError('Ask an admin to set a new password for you.', 403, null, true)
      },
    },
  ],
  hooks: {
    beforeOperation: [
      async ({ args, operation, req }) => {
        if (operation === 'login') req.context.accountAtSignIn = await readAccount(req, args.data)
        return args
      },
    ],
    beforeLogin: [
      async ({ req, user }) => {
        const before = req.context.accountAtSignIn as Account | undefined
        if (!before) return // A password reset, which doesn't have this problem.
        const now = await readAccount(req, user)
        if (now?.updatedAt !== before.updatedAt) {
          throw new APIError('This account was just changed. Please sign in again.', 409)
        }
      },
    ],
    beforeValidate: [
      ({ data, operation, originalDoc }) => {
        // Changes that don't touch the password arrive without one.
        if (operation === 'update' && (data?.password ?? null) === null) return data
        const result = checkPassword(data?.password, data?.email ?? originalDoc?.email)
        // An APIError, because Payload's form drops the reason from a field error.
        if (result !== true) throw new APIError(result, 400)
        return data
      },
    ],
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        const losesAdmin =
          operation === 'update' && originalDoc?.role === 'admin' && data.role === 'editor'
        if (losesAdmin) await keepAnotherAdmin(req, originalDoc.id)
        return data
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        const user = await req.payload.findByID({ collection: 'users', id, depth: 0, req })
        if (user.role === 'admin') await keepAnotherAdmin(req, id)
      },
    ],
  },
  fields: [
    {
      // Payload stores only a scrambled version of this. Declared here because resetting a
      // password checks this field instead of running the hook above.
      name: 'password',
      type: 'text',
      hidden: true,
      validate: (value: unknown, { data, operation }: { data: unknown; operation?: string }) => {
        if (operation === 'update' && (value === undefined || value === null)) return true
        return checkPassword(value, (data as { email?: string }).email)
      },
    },
    { name: 'name', label: 'Full name', type: 'text', required: true },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      options: [
        { label: 'Admin: can do everything', value: 'admin' },
        { label: 'Editor: can write and publish content', value: 'editor' },
      ],
      access: { create: isAdminField, update: isAdminField },
    },
    {
      // REQ-087 (ADR-0031 P16): an admin can stop one person using the Claude connector. Applies on their next request.
      name: 'claudeAccess',
      label: 'Claude access',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'Lets this person change the website through Claude, with the same rights as here.' },
      access: { create: isAdminField, update: isAdminField },
    },
  ],
})
