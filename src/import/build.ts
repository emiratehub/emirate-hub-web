import type { Item } from './run'
import type { SanityDoc } from './snapshot'

/** Turns the saved Sanity items into Payload items, in an order where each one's links exist. */

type LeadStatus = SanityDoc & {
  title: string
  slug: { current: string }
  order: number
  outcome: string
  isDefault?: boolean
  isActive?: boolean
  color: string
  bgColor: string
  borderColor: string
  textColor: string
}

const ofType = <T extends SanityDoc>(docs: SanityDoc[], type: string) => docs.filter((doc) => doc._type === type) as T[]

const leadStatuses = (docs: SanityDoc[]): Item[] =>
  ofType<LeadStatus>(docs, 'leadStatus')
    // The default first, so saving it never changes another status (REQ-003).
    .sort((a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)) || a.order - b.order)
    .map((status) => ({
      source: `leadStatus:${status._id}`,
      collection: 'lead-statuses',
      data: {
        title: status.title,
        webName: status.slug.current,
        // Sanity counts from 0, Payload from 1.
        position: status.order + 1,
        outcome: status.outcome,
        isDefault: Boolean(status.isDefault),
        isActive: status.isActive !== false,
        colours: { main: status.color, background: status.bgColor, border: status.borderColor, text: status.textColor },
      },
    }))

export const buildItems = (docs: SanityDoc[]): Item[] => [...leadStatuses(docs)]
