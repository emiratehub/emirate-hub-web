/** Web pages, email, phone, and pages on this site. Anything else, such as `javascript:`, is refused. */
export const isSafeLink = (value: unknown) => {
  if (typeof value !== 'string' || /[\s\\]/.test(value)) return false
  if (value.startsWith('#') || (value.startsWith('/') && !value.startsWith('//'))) return true
  if (/^(mailto|tel):.+/i.test(value)) return true
  return /^https:\/\//i.test(value) && URL.canParse(value)
}

export const LINK_HELP = 'Use an address that starts with https://, or a page on this site like /services.'
