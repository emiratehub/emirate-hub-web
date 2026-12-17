import Image from 'next/image'
import Link from 'next/link'
import type { JSX } from 'react'
import { convertLexicalToPlaintext } from '@payloadcms/richtext-lexical/plaintext'
import type {
  SerializedAutoLinkNode,
  SerializedLinkNode,
  SerializedUploadNode,
} from '@payloadcms/richtext-lexical'
import { type JSXConvertersFunction, ListJSXConverter, RichText } from '@payloadcms/richtext-lexical/react'

import type { LegalPage, Media, Post } from '../../payload-types'
import { isSafeLink } from '../cms/links'
import { pictureOf } from './site'

export type RichTextData = Post['content'] | LegalPage['content']

export type RichTextHeading = {
  id: string
  text: string
  tag: 'h2' | 'h3' | 'h4'
}

const HEADING_CLASSES: Record<'h2' | 'h3' | 'h4', string> = {
  h2: 'text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight leading-snug mt-8 first:mt-0 mb-3 scroll-mt-28',
  h3: 'text-lg sm:text-xl md:text-2xl font-bold text-gray-900 tracking-tight leading-snug mt-6 first:mt-0 mb-2.5 scroll-mt-28',
  h4: 'text-base sm:text-lg font-bold text-gray-900 tracking-tight leading-snug mt-5 first:mt-0 mb-2 scroll-mt-28',
}

const PARAGRAPH_CLASS = 'text-gray-700 text-base sm:text-lg leading-[1.8] font-light'
const LINK_CLASS = 'text-primary font-medium underline underline-offset-4 hover:opacity-80 transition-opacity'

type HeadingTag = 'h2' | 'h3' | 'h4'

const isHeadingTag = (tag: unknown): tag is HeadingTag => tag === 'h2' || tag === 'h3' || tag === 'h4'

const headingText = (node: RichTextData['root']['children'][number]): string =>
  convertLexicalToPlaintext({
    data: {
      root: {
        type: 'root',
        version: 1,
        direction: 'ltr',
        format: '',
        indent: 0,
        children: [node],
      },
    },
  }).trim()

/** Top-level headings in the rich text, each with a stable anchor id. */
export const richTextHeadings = (data: RichTextData | null | undefined): RichTextHeading[] => {
  const children = data?.root?.children
  if (!Array.isArray(children)) return []
  const headings: RichTextHeading[] = []
  for (const child of children) {
    if (child?.type !== 'heading' || !isHeadingTag(child.tag)) continue
    const text = headingText(child)
    if (!text) continue
    headings.push({ id: `section-${headings.length}`, text, tag: child.tag })
  }
  return headings
}

const headingIdMap = (data: RichTextData | null | undefined): Map<object, string> => {
  const map = new Map<object, string>()
  const children = data?.root?.children
  if (!Array.isArray(children)) return map
  let index = 0
  for (const child of children) {
    if (child?.type !== 'heading' || !isHeadingTag(child.tag)) continue
    if (!headingText(child)) continue
    map.set(child, `section-${index}`)
    index += 1
  }
  return map
}

/** The page a link goes to, or null when visitors can't open it, for example because it isn't published. */
const internalHref = (linkNode: SerializedLinkNode): string | null => {
  const doc = linkNode.fields.doc
  if (!doc || typeof doc.value !== 'object' || doc.value === null) return null
  const webName = doc.value.webName
  if (typeof webName !== 'string' || !webName) return null
  if (doc.relationTo === 'services') return `/services/${webName}`
  if (doc.relationTo === 'posts') return `/blog/${webName}`
  if (doc.relationTo === 'legal-pages') return `/${webName}`
  return null
}

const renderLink = (
  node: SerializedLinkNode | SerializedAutoLinkNode,
  children: React.ReactNode,
): JSX.Element => {
  const newTab = Boolean(node.fields.newTab)
  const rawHref =
    node.type === 'link' && node.fields.linkType === 'internal'
      ? internalHref(node)
      : (node.fields.url ?? '')
  // C2: a link visitors can't follow shows as its words, not as a link to nowhere.
  if (rawHref === null) return <>{children}</>
  const href = isSafeLink(rawHref) ? rawHref : '#'

  if (!newTab && href.startsWith('/')) {
    return (
      <Link href={href} className={LINK_CLASS}>
        {children}
      </Link>
    )
  }

  return (
    <a
      href={href}
      target={newTab ? '_blank' : undefined}
      rel={newTab ? 'noopener noreferrer' : undefined}
      className={LINK_CLASS}
    >
      {children}
    </a>
  )
}

const renderUpload = (node: SerializedUploadNode): JSX.Element | null => {
  if (typeof node.value !== 'object' || node.value === null) return null
  const doc = node.value as Media
  const pic = pictureOf(doc)
  if (!pic) return null
  if (doc.mimeType && !doc.mimeType.startsWith('image/')) {
    return (
      <a href={pic.url} rel="noopener noreferrer" className={LINK_CLASS}>
        {doc.filename || pic.alt || 'Download file'}
      </a>
    )
  }
  const fields = node.fields as { alt?: string } | undefined
  const alt = fields?.alt || pic.alt || ''
  return (
    <figure className="my-6">
      <Image
        src={pic.url}
        alt={alt}
        width={pic.width || 1200}
        height={pic.height || 800}
        sizes="(max-width: 1024px) 100vw, 768px"
        className="w-full h-auto rounded-2xl border border-gray-200/80 shadow-xs"
      />
    </figure>
  )
}

/** Renders Payload rich text with the website's typography, brand links and media paths. */
export function RichTextBody({ data }: { data: RichTextData | null | undefined }) {
  if (!data?.root) return null

  const headingIds = headingIdMap(data)
  const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
    ...defaultConverters,
    heading: ({ node, nodesToJSX }) => {
      const children = nodesToJSX({ nodes: node.children })
      const Tag = isHeadingTag(node.tag) ? node.tag : 'h2'
      return (
        <Tag id={headingIds.get(node)} className={HEADING_CLASSES[Tag]}>
          {children}
        </Tag>
      )
    },
    paragraph: ({ node, nodesToJSX }) => {
      const children = nodesToJSX({ nodes: node.children })
      if (!children?.length) {
        return (
          <p className={PARAGRAPH_CLASS}>
            <br />
          </p>
        )
      }
      return <p className={PARAGRAPH_CLASS}>{children}</p>
    },
    list: ({ node, nodesToJSX }) => {
      const children = nodesToJSX({ nodes: node.children })
      if (node.tag === 'ol') {
        return (
          <ol className="list-decimal pl-6 space-y-2 text-gray-700 text-base sm:text-lg leading-[1.8] font-light my-4">
            {children}
          </ol>
        )
      }
      return (
        <ul className="list-disc pl-6 space-y-2 text-gray-700 text-base sm:text-lg leading-[1.8] font-light my-4">
          {children}
        </ul>
      )
    },
    listitem: (args) => {
      if ('listType' in args.parent && args.parent?.listType === 'check') {
        return typeof ListJSXConverter.listitem === 'function'
          ? ListJSXConverter.listitem(args)
          : null
      }
      const hasSubLists = args.node.children.some((child) => child.type === 'list')
      const children = args.nodesToJSX({ nodes: args.node.children })
      const isOrdered = 'tag' in args.parent && args.parent.tag === 'ol'
      return (
        <li className={hasSubLists ? 'list-none' : 'pl-1'} value={isOrdered ? args.node.value : undefined}>
          {children}
        </li>
      )
    },
    quote: ({ node, nodesToJSX }) => {
      const children = nodesToJSX({ nodes: node.children })
      return (
        <blockquote className="text-gray-800 text-lg sm:text-xl font-serif italic leading-relaxed pl-6 border-l-4 border-primary my-6">
          {children}
        </blockquote>
      )
    },
    link: ({ node, nodesToJSX }) => renderLink(node, nodesToJSX({ nodes: node.children })),
    autolink: ({ node, nodesToJSX }) => renderLink(node, nodesToJSX({ nodes: node.children })),
    upload: ({ node }) => renderUpload(node),
    horizontalrule: () => <hr className="my-8 border-gray-200" />,
  })

  return <RichText data={data} converters={converters} className="space-y-4" />
}
