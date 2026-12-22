import { convertLexicalToMarkdown, convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import type { CollectionSlug, PayloadRequest, RichTextField } from 'payload'

import { isSafeLink, LINK_HELP } from '../../links'

/**
 * REQ-088 (ADR-0031 P19): Claude reads and writes the formatted text of posts and legal pages as Markdown.
 * The editor allows headings 2 to 4, bold, italic, lists, quotes, links and pictures (ADR-0024 Q8).
 * A picture stands on its own line as [[picture:ID]], so an edit keeps it.
 */
export const MARKDOWN_HELP =
  'Markdown: ## to #### headings (the title is the only heading 1), **bold**, *italic*, - lists, 1. lists, > quotes, [links](https://…) or [links](/services/…). A picture is its own line, [[picture:ID]], with an ID from searchImages. Keep the [[picture:…]] lines you were given where you want the pictures.'

type Node = { type?: string; text?: string; children?: Node[]; value?: unknown; fields?: Record<string, unknown> } & Record<string, unknown>

const PICTURE = /^\[\[picture:([A-Za-z0-9_-]+)\]\]$/

const configFor = (req: PayloadRequest, collection: CollectionSlug, fieldName: string) => {
  const field = req.payload.collections[collection].config.fields.find((f) => 'name' in f && f.name === fieldName) as RichTextField
  return editorConfigFactory.fromField({ field })
}

/** The rich text fields at the top level of a list, by name. */
export const richTextFields = (req: PayloadRequest, collection: CollectionSlug) =>
  req.payload.collections[collection].config.fields.flatMap((f) => (f.type === 'richText' ? [f.name] : []))

const textParagraph = (text: string): Node => ({
  type: 'paragraph',
  version: 1,
  direction: 'ltr',
  format: '',
  indent: 0,
  textFormat: 0,
  children: [{ type: 'text', version: 1, text, format: 0, mode: 'normal', style: '', detail: 0 }],
})

const idOf = (value: unknown) => (typeof value === 'object' && value !== null ? String((value as { id?: unknown }).id) : String(value))

export const toMarkdown = async (req: PayloadRequest, collection: CollectionSlug, fieldName: string, data: unknown) => {
  if (!data || typeof data !== 'object') return ''
  const copy = structuredClone(data) as { root: Node }
  // Pictures become a line Claude can see and keep.
  const swap = (node: Node) => {
    node.children = node.children?.map((child) => (child.type === 'upload' ? textParagraph(`[[picture:${idOf(child.value)}]]`) : (swap(child), child)))
  }
  swap(copy.root)
  return convertLexicalToMarkdown({ data: copy as never, editorConfig: await configFor(req, collection, fieldName) })
}

export type Converted = { content: unknown } | { error: string }

export const fromMarkdown = async (req: PayloadRequest, collection: CollectionSlug, fieldName: string, markdown: string): Promise<Converted> => {
  const text = markdown
    .replace(/\r\n/g, '\n')
    .replace(/^# (?=\S)/gm, '## ') // The title is the page's only heading 1.
    .replace(/^#{5,6} (?=\S)/gm, '#### ')
    .replace(/^[ \t]*(\[\[picture:[^\]]+\]\])[ \t]*$/gm, '\n$1\n') // Always its own paragraph.
  if (/!\[[^\]]*\]\(/.test(text) || /<img\b/i.test(text))
    return { error: `Pictures go in as their own line, [[picture:ID]], with an ID from searchImages. ${MARKDOWN_HELP}` }
  if (/^(```|~~~)/m.test(text)) return { error: 'Code blocks are not available in this editor. Write it as normal text.' }

  // Link addresses as written. Some unsafe ones never become links and would be left as stray text.
  const bad = new Set<string>(
    [
      ...[...text.matchAll(/\]\(\s*<?([^)\s>]+)/g)].map((m) => m[1]),
      ...[...text.matchAll(/^\s{0,3}\[[^\]]+\]:\s*<?(\S+?)>?(?:\s|$)/gm)].map((m) => m[1]),
      ...[...text.matchAll(/<([a-z][a-z0-9+.-]*:[^>\s]*)>/gi)].map((m) => m[1]),
    ].filter((url) => !isSafeLink(url)),
  )
  const content = convertMarkdownToLexical({ editorConfig: await configFor(req, collection, fieldName), markdown: text }) as unknown as { root: Node }
  const pictures: string[] = []
  const walk = (node: Node) => {
    if (node.type === 'link' || node.type === 'autolink') {
      const url = String(node.fields?.url ?? '')
      if (node.fields?.linkType !== 'internal' && !isSafeLink(url)) bad.add(url)
    }
    node.children = node.children?.map((child) => {
      const only = child.type === 'paragraph' && child.children?.length === 1 ? child.children[0] : null
      const id = only?.type === 'text' ? only.text?.trim().match(PICTURE)?.[1] : undefined
      if (!id) return (walk(child), child)
      pictures.push(id)
      return { type: 'upload', version: 3, format: '', id: crypto.randomUUID().replace(/-/g, '').slice(0, 24), relationTo: 'media', value: id, fields: {} }
    })
  }
  walk(content.root)
  if (bad.size) return { error: `These link addresses aren't allowed: ${[...bad].join(', ')}. ${LINK_HELP}` }
  if (JSON.stringify(content).includes('[[picture:')) return { error: 'A [[picture:ID]] line must stand on its own, not inside a list or quote.' }
  if (pictures.length) {
    const found = await req.payload.find({ collection: 'media', where: { id: { in: pictures } }, depth: 0, limit: pictures.length, req, overrideAccess: false, user: req.user })
    const missing = pictures.filter((id) => !found.docs.some((d) => String(d.id) === id))
    if (missing.length) return { error: `No picture with these IDs: ${missing.join(', ')}. Find one with searchImages.` }
  }
  return { content }
}
