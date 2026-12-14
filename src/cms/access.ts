import type { Access, FieldAccess, PayloadRequest } from 'payload'

/** ADR-0013: who can do what. Every collection uses these. */
export type Role = 'admin' | 'editor'

const roleOf = (req: PayloadRequest): Role | undefined => req.user?.role

export const isAdmin: Access = ({ req }) => roleOf(req) === 'admin'

/** Anyone with an account: an admin or an editor. */
export const isStaff: Access = ({ req }) => Boolean(roleOf(req))

export const isAdminOrSelf: Access = ({ req }) => {
  if (roleOf(req) === 'admin') return true
  return req.user ? { id: { equals: req.user.id } } : false
}

export const isAdminField: FieldAccess = ({ req }) => roleOf(req) === 'admin'
