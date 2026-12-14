import { convertLexicalToPlaintext } from '@payloadcms/richtext-lexical/plaintext'

type Content = Parameters<typeof convertLexicalToPlaintext>[0]['data']

const WORDS_A_MINUTE = 200

/** How many minutes a post takes to read, rounded up. */
export const readingMinutes = (content: Content) => {
  const words = convertLexicalToPlaintext({ data: content }).split(/\s+/).filter(Boolean)
  return Math.max(1, Math.ceil(words.length / WORDS_A_MINUTE))
}
