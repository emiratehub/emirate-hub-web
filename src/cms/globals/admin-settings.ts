import type { Access, Field, GlobalConfig } from 'payload'

import { isAdmin } from '../access'
import { VERSIONS_KEPT } from '../publishing'

type Options = { slug: string; label: string; description: string; read: Access; fields: Field[] }

/** REQ-003: a settings page that only admins change. It has no drafts, so a save applies at once. */
export const adminSettings = ({ description, read, ...page }: Options): GlobalConfig => ({
  ...page,
  // ADR-0029 Q69: said on every settings page, which has no drafts and no preview.
  admin: { group: 'Company', description: `${description} Saving changes the website straight away.` },
  versions: { max: VERSIONS_KEPT },
  access: { read, readVersions: isAdmin, update: isAdmin },
})

/** The website shows these, so there is nothing to hide. */
export const everyone: Access = () => true
