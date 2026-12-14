import type { Access, FieldAccess, PayloadRequest, Where } from 'payload'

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

// Without this, anyone could read the bin by adding `?trash=true` to the address.
export const notInBin: Where = { deletedAt: { exists: false } }

/** REQ-006: staff see everything. Everyone else sees only what is published, and never the bin. */
export const publicOrStaff: Access = (args) =>
  isStaff(args) || { and: [{ _status: { equals: 'published' } }, notInBin] }

/** The same for a settings page, which has no bin. */
export const publicPageOrStaff: Access = (args) => isStaff(args) || { _status: { equals: 'published' } }

/** For a list without drafts. */
export const unlessInBin: Access = (args) => isStaff(args) || notInBin

/** Moving something to the bin and deleting it for good can have different rules. */
export const binOrDelete =
  ({ bin, forGood }: { bin: Access; forGood: Access }): Access =>
  (args) =>
    args.data?.deletedAt ? bin(args) : forGood(args)

export const isAdminField: FieldAccess = ({ req }) => roleOf(req) === 'admin'
