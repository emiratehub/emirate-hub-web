'use client'

import { useAllFormFields } from '@payloadcms/ui'

import { DESCRIPTION_LIMIT, previewOf, TITLE_LIMIT } from '../search-preview'

/** Where a page's own title, description and address come from, by field path. */
export type PreviewSource = {
  /** Field paths joined with spaces, for example ['hero.title', 'hero.highlight']. */
  title?: string[]
  description?: string
  /** The address, with {field} replaced by that field's value, for example /blog/{webName}. */
  path: string
  /** The home page: its title has no ending, and its own title is the default one. */
  home?: boolean
}

type Props = { source: PreviewSource; siteUrl: string; titleEnding: string; defaultTitle: string; defaultDescription: string }

const Counter = ({ label, length, limit }: { label: string; length: number; limit: number }) => (
  <span style={{ color: length > limit ? 'var(--theme-warning-650)' : 'var(--theme-elevation-500)' }}>
    {label}: {length} / {limit}
    {length > limit && ' — Google may cut this short. You can still save.'}
  </span>
)

export const SearchPreviewBox = ({ source, siteUrl, titleEnding, defaultTitle, defaultDescription }: Props) => {
  const [fields] = useAllFormFields()
  const text = (path: string) => {
    const value = fields[path]?.value
    return typeof value === 'string' ? value : ''
  }
  const preview = previewOf({
    title: text('seo.title'),
    description: text('seo.description'),
    fallbackTitle: source.home ? defaultTitle : (source.title ?? []).map(text).filter(Boolean).join(' '),
    fallbackDescription: (source.description && text(source.description)) || defaultDescription,
    path: source.path.replace(/\{(\w+)\}/g, (_, name: string) => text(name)),
    siteUrl,
    titleEnding,
    home: source.home,
  })
  return (
    <div data-testid="search-preview" style={{ marginBottom: 24 }}>
      <div style={{ fontWeight: 600, marginBottom: 8 }}>Google preview</div>
      <div style={{ border: '1px solid var(--theme-elevation-150)', borderRadius: 8, padding: 16, fontFamily: 'arial, sans-serif', background: '#fff' }}>
        <div style={{ fontSize: 12, color: '#4d5156' }}>{preview.url}</div>
        <div style={{ fontSize: 20, color: '#1a0dab', lineHeight: 1.3, margin: '4px 0' }}>{preview.title}</div>
        <div style={{ fontSize: 14, color: '#4d5156', lineHeight: 1.6 }}>{preview.description}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8, fontSize: 13 }}>
        <Counter label="Title" length={preview.titleLength} limit={TITLE_LIMIT} />
        <Counter label="Description" length={preview.descriptionLength} limit={DESCRIPTION_LIMIT} />
      </div>
    </div>
  )
}
