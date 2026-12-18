import type { UIFieldServerProps } from 'payload'

import { SearchPreviewBox, type PreviewSource } from './SearchPreviewBox'

/**
 * REQ-081 (ADR-0029 Q34): the Google preview under each page's search boxes. Search and tracking is
 * admin-only, so the title ending and default description are read here, on the server, for editors too.
 */
export const SearchPreview = async ({ payload, source }: UIFieldServerProps & { source: PreviewSource }) => {
  const [settings, company] = await Promise.all([
    payload.findGlobal({ slug: 'search-tracking', depth: 0, overrideAccess: true }),
    payload.findGlobal({ slug: 'company-details', depth: 0, overrideAccess: true }),
  ])
  return (
    <SearchPreviewBox
      source={source}
      siteUrl={process.env.SITE_URL ?? ''}
      // #174 (ADR-0029 Q60): an empty title ending uses the company name, as on the website.
      titleEnding={settings.titleEnding || company.name || ''}
      defaultTitle={settings.defaultTitle ?? ''}
      defaultDescription={settings.defaultDescription ?? ''}
    />
  )
}
