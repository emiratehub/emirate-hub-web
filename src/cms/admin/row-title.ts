const LONGEST = 60
const STORED_ID = /^[0-9a-f]{24}$/

/**
 * REQ-085 (ADR-0029 Q58): what a closed row in a repeating list shows: its first words, or its
 * kind and number while it has none. Kept plain so it can be tested without the admin.
 */
export const rowTitle = (data: unknown, singular: string, index = 0, from?: string[]): string => {
  const row = data && typeof data === 'object' ? (data as Record<string, unknown>) : {}
  // The list's own field order when known; the admin hands over the values in no fixed order.
  const values = from ? from.map((name) => row[name]) : Object.entries(row).filter(([key]) => key !== 'id').map(([, value]) => value)
  const words = values.find((value): value is string => typeof value === 'string' && value.trim() !== '' && !STORED_ID.test(value))
  if (!words) return `${singular} ${String(index + 1).padStart(2, '0')}`
  const text = words.trim().replace(/\s+/g, ' ')
  return text.length > LONGEST ? `${text.slice(0, LONGEST).trimEnd()}…` : text
}
