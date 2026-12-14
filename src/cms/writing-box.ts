import {
  BlockquoteFeature,
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  ItalicFeature,
  lexicalEditor,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
  UploadFeature,
} from '@payloadcms/richtext-lexical'
import type { TextField } from 'payload'

import { isSafeLink, LINK_HELP } from './links'

const address: TextField = {
  name: 'url',
  label: 'Address',
  type: 'text',
  required: true,
  admin: { condition: (_, link) => link?.linkType !== 'internal', description: LINK_HELP },
  validate: (value: unknown, { siblingData }: { siblingData: { linkType?: string } }) =>
    siblingData?.linkType === 'internal' || isSafeLink(value) || LINK_HELP,
}

/** ADR-0024 Q8: what posts and legal pages can use. The page title is heading 1, so it isn't offered. */
export const writingBox = lexicalEditor({
  features: [
    FixedToolbarFeature(),
    InlineToolbarFeature(),
    ParagraphFeature(),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    BoldFeature(),
    ItalicFeature(),
    UnorderedListFeature(),
    OrderedListFeature(),
    BlockquoteFeature(),
    UploadFeature(),
    LinkFeature({
      enabledCollections: ['services', 'posts', 'legal-pages'],
      disableAutoLinks: true, // They skip the check on the address.
      fields: ({ defaultFields }) => defaultFields.map((f) => (f.name === 'url' ? address : f)),
    }),
  ],
})
