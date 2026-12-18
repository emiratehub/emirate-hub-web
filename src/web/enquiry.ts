/** #199: the enquiry form's place on the home page. */
export const ENQUIRY_SECTION = 'contact-us'

/**
 * #199: the one address that opens the enquiry form, asking about a service when one is given. The
 * form reads `slug` and `service` to choose it.
 */
export const enquiryHref = (service?: { webName: string; title: string } | null): string => {
  if (!service) return `/#${ENQUIRY_SECTION}`
  const query = new URLSearchParams({ slug: service.webName, service: service.title }).toString().replace(/\+/g, '%20')
  return `/?${query}#${ENQUIRY_SECTION}`
}
