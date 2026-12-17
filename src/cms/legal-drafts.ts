import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import type { Payload, RichTextField } from 'payload'

import type { CompanyDetail, LegalPage } from '../../payload-types'

/** REQ-083 (ADR-0029 Q38): the starter drafts, kept in docs/legal so their history is reviewable. */
export const LEGAL_DRAFTS = [
  { title: 'Privacy Policy', file: 'privacy-policy-draft.md' },
  { title: 'Terms and Conditions', file: 'terms-draft.md' },
].map((draft) => ({
  ...draft,
  markdown: () => readFile(path.resolve(/* turbopackIgnore: true */ process.cwd(), 'docs/legal', draft.file), 'utf8'),
}))

/** Fills the {{…}} gaps from Company details. A missing detail leaves a visible gap to fill by hand. */
export const fillDraft = (markdown: string, company: CompanyDetail | null) => {
  const address = company?.address
  const values: Record<string, string | null | undefined> = {
    legalName: company?.legalName || company?.name,
    address: [address?.unit, address?.building, address?.area].filter(Boolean).join(', '),
    email: company?.email,
    phone: company?.phone,
  }
  return markdown.replace(/\{\{(\w+)\}\}/g, (_, name: string) => values[name] || `[${name}: fill in]`)
}

/**
 * Saves each starter text as the latest draft of the legal page with its title, or as a new draft.
 * Never publishes, so visitors see nothing until someone qualified has checked it (N6).
 */
export const loadLegalDrafts = async (payload: Payload) => {
  const company = await payload.findGlobal({ slug: 'company-details', depth: 0 })
  const field = payload.collections['legal-pages'].config.fields.find((f) => 'name' in f && f.name === 'content') as RichTextField
  const editorConfig = field ? editorConfigFactory.fromField({ field }) : await editorConfigFactory.default({ config: payload.config })
  const loaded: string[] = []
  for (const draft of LEGAL_DRAFTS) {
    const content = convertMarkdownToLexical({ editorConfig, markdown: fillDraft(await draft.markdown(), company) }) as LegalPage['content']
    const [existing] = (await payload.find({ collection: 'legal-pages', draft: true, where: { title: { equals: draft.title } }, limit: 1, depth: 0 })).docs
    if (existing) {
      await payload.update({ collection: 'legal-pages', id: existing.id, draft: true, data: { content, _status: 'draft' } })
    } else {
      await payload.create({ collection: 'legal-pages', draft: true, data: { title: draft.title, content, _status: 'draft' } })
    }
    loaded.push(draft.title)
  }
  return loaded
}
