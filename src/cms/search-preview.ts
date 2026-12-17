import { pageTitle } from '../web/seo'

/** REQ-081 (ADR-0029 Q35): Google cuts titles and descriptions past about these lengths. */
export const TITLE_LIMIT = 60
export const DESCRIPTION_LIMIT = 160

type Input = {
  title?: string | null
  description?: string | null
  fallbackTitle?: string | null
  fallbackDescription?: string | null
  path: string
  siteUrl: string
  titleEnding?: string | null
  home?: boolean
}

/** What Google would show for a page, as the website builds it. Empty boxes use the page's own text. */
export const previewOf = ({ title, description, fallbackTitle, fallbackDescription, path, siteUrl, titleEnding, home }: Input) => {
  const shownTitle = pageTitle(title?.trim() || fallbackTitle || '', { home, ending: titleEnding ?? '' })
  const shownDescription = description?.trim() || fallbackDescription?.trim() || ''
  const host = siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')
  const parts = path.split('/').filter(Boolean)
  return {
    title: shownTitle,
    description: shownDescription,
    url: [host, ...parts].join(' › '),
    titleLength: shownTitle.length,
    descriptionLength: shownDescription.length,
    titleTooLong: shownTitle.length > TITLE_LIMIT,
    descriptionTooLong: shownDescription.length > DESCRIPTION_LIMIT,
  }
}
