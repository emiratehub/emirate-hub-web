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

/** REQ-006: staff see everything. Everyone else sees only what is published. */
export const publicOrStaff: Access = (args) => isStaff(args) || { _status: { equals: 'published' } }

/** Moving something to the bin and deleting it for good can have different rules. */
export const binOrDelete =
  ({ bin, forGood }: { bin: Access; forGood: Access }): Access =>
  (args) =>
    args.data?.deletedAt ? bin(args) : forGood(args)

export const isAdminField: FieldAccess = ({ req }) => roleOf(req) === 'admin'
