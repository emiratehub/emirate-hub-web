import type { Access, CollectionConfig, FieldAccess } from 'payload'

// ADR-0031 P17: storage for the connector sign-in. Clients and codes are closed to every API: only the sign-in
// and the connector use them, through the Local API. Tokens show in the admin as "Claude connections", so people
// can see and revoke them (REQ-091). The hashes are never readable.
const closed = { read: () => false, create: () => false, update: () => false, delete: () => false }

/** Admins: every connection. Editors: their own. */
const adminOrOwn: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'admin') return true
  if (user.role === 'editor') return { user: { equals: user.id } }
  return false
}
const never: FieldAccess = () => false
const readOnly = { access: { create: never, update: never }, admin: { readOnly: true } }

export const oauthClients: CollectionConfig = {
  slug: 'oauth-clients',
  admin: { hidden: true },
  access: closed,
  fields: [
    { name: 'clientId', type: 'text', required: true, unique: true, index: true },
    { name: 'clientName', type: 'text' },
    { name: 'redirectUris', type: 'json', required: true },
    { name: 'lastUsedAt', type: 'date', index: true },
  ],
}

export const oauthCodes: CollectionConfig = {
  slug: 'oauth-codes',
  admin: { hidden: true },
  access: closed,
  fields: [
    { name: 'codeHash', type: 'text', required: true, unique: true, index: true },
    { name: 'clientId', type: 'text', required: true },
    { name: 'user', type: 'relationship', relationTo: 'users', required: true },
    { name: 'redirectUri', type: 'text', required: true },
    { name: 'codeChallenge', type: 'text', required: true },
    { name: 'expiresAt', type: 'date', required: true, index: true },
  ],
}

export const oauthTokens: CollectionConfig = {
  slug: 'oauth-tokens',
  labels: { singular: 'Claude connection', plural: 'Claude connections' },
  admin: {
    group: 'Admin',
    useAsTitle: 'clientName',
    defaultColumns: ['user', 'clientName', 'lastUsedAt', 'refreshExpiresAt', 'revoked'],
    description:
      'Claude apps signed in to this site, one row per connection. Tick "Revoked" and save to disconnect one. Removing an account, or its Claude access, also cuts it off.',
  },
  access: { read: adminOrOwn, update: adminOrOwn, create: () => false, delete: () => false },
  fields: [
    // Written only by the sign-in (Local API, overrideAccess). Never readable or writable through any API.
    { name: 'accessHash', type: 'text', required: true, unique: true, index: true, hidden: true, access: { create: never, update: never } },
    { name: 'refreshHash', type: 'text', required: true, unique: true, index: true, hidden: true, access: { create: never, update: never } },
    // The refresh token this one replaced. Presented again, it means a copy was stolen, so the connection is revoked.
    { name: 'previousRefreshHash', type: 'text', index: true, hidden: true, access: { create: never, update: never } },
    { name: 'clientId', type: 'text', required: true, ...readOnly, admin: { readOnly: true, hidden: true } },
    { name: 'clientName', label: 'App', type: 'text', ...readOnly },
    { name: 'user', label: 'Account', type: 'relationship', relationTo: 'users', required: true, index: true, ...readOnly },
    { name: 'lastUsedAt', label: 'Last used', type: 'date', ...readOnly, admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'accessExpiresAt', type: 'date', required: true, ...readOnly, admin: { readOnly: true, hidden: true } },
    { name: 'refreshExpiresAt', label: 'Expires', type: 'date', required: true, index: true, ...readOnly, admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    {
      name: 'revoked',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Disconnects this Claude app now. It has to sign in again to reconnect.' },
      // One-way: un-ticking would bring back a connection someone meant to end.
      hooks: { beforeChange: [({ value, originalDoc }) => Boolean((originalDoc as { revoked?: boolean } | undefined)?.revoked) || Boolean(value)] },
    },
  ],
}
