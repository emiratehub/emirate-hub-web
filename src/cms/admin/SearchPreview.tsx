import type { UIFieldServerProps } from 'payload'

import { SearchPreviewBox, type PreviewSource } from './SearchPreviewBox'

/**
 * REQ-081 (ADR-0029 Q34): the Google preview under each page's search boxes. Search and tracking is
 * admin-only, so the title ending and default description are read here, on the server, for editors too.
 */
export const SearchPreview = async ({ payload, source }: UIFieldServerProps & { source: PreviewSource }) => {
  const settings = await payload.findGlobal({ slug: 'search-tracking', depth: 0, overrideAccess: true })
  return (
    <SearchPreviewBox
      source={source}
      siteUrl={process.env.SITE_URL ?? ''}
      titleEnding={settings.titleEnding ?? ''}
      defaultTitle={settings.defaultTitle ?? ''}
      defaultDescription={settings.defaultDescription ?? ''}
    />
  )
}
