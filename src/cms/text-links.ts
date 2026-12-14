import type { CollectionSlug, PayloadRequest, Where } from 'payload'

import { notInBin } from './access'

type Linked = { relationTo: CollectionSlug; value: string }
type Target = { relationTo?: unknown; value?: unknown }

const asLinked = ({ relationTo, value }: Target): Linked => ({
  relationTo: relationTo as CollectionSlug,
  value: String((value as { id?: string } | null)?.id ?? value),
})

/** The pictures and pages that a writing box points to, anywhere in an item. */
const findLinked = (node: unknown): { pictures: Linked[]; pages: Linked[] } => {
  const found = { pictures: [] as Linked[], pages: [] as Linked[] }
  if (!node || typeof node !== 'object') return found
  const { type, fields } = node as { type?: string; fields?: { linkType?: string; doc?: Target } }
  if (type === 'upload' && 'relationTo' in node) found.pictures.push(asLinked(node))
  if (type === 'link' && fields?.linkType === 'internal') found.pages.push(asLinked(fields.doc ?? {}))
  for (const child of Object.values(node)) {
    const { pictures, pages } = findLinked(child)
    found.pictures.push(...pictures)
    found.pages.push(...pages)
  }
  return found
}

const allExist = async (req: PayloadRequest, linked: Linked[], rule: Where) => {
  for (const { relationTo, value } of linked) {
    if (!req.payload.collections[relationTo]) return false
    const where = { and: [{ id: { equals: value } }, rule] }
    if (!(await req.payload.db.findOne({ collection: relationTo, where, req }))) return false
  }
  return true
}

/**
 * What's wrong with the text of something that's about to be published, if anything. Other boxes
 * check this themselves, but Payload doesn't check what's inside a writing box.
 */
export const problemInText = async (
  req: PayloadRequest,
  doc: object,
  itself: Linked,
): Promise<string | undefined> => {
  const { pictures, pages } = findLinked(doc)
  const others = pages.filter((p) => p.relationTo !== itself.relationTo || p.value !== itself.value)
  if (!(await allExist(req, pictures, notInBin))) {
    return "The text has a picture that's in the bin or deleted. Remove it or pick another."
  }
  if (!(await allExist(req, others, { and: [notInBin, { _status: { equals: 'published' } }] }))) {
    return "The text links to a page that isn't published. Publish that page first, or remove the link."
  }
}
