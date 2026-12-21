import type { SelectOption } from "../../../types/common/contactForm";

/**
 * #205: how the enquiry form's service list is made and how a service sent from a link or a button is
 * chosen, so it can be tested on its own.
 */

export type ServiceDetail = string | { slug?: string; title?: string };

export const OTHER_BUSINESS = "other-business";

export const normalizeKey = (str?: string | null): string =>
  str
    ? str
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
    : "";

export const normalizeLabel = (str?: string | null): string =>
  str
    ? str
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
    : "";

const keysOf = (option: SelectOption) => ({
  slug: normalizeKey(option.slug || option.value),
  label: normalizeLabel(option.label || option.title),
});

/** Leaves out options with no name, and any whose web name or label is already in the list. */
export const withoutRepeats = (options: SelectOption[]): SelectOption[] => {
  const seenSlugs = new Set<string>();
  const seenLabels = new Set<string>();
  const result: SelectOption[] = [];
  for (const option of options) {
    const { slug, label } = keysOf(option);
    if (!slug && !label) continue;
    if (seenSlugs.has(slug) || seenLabels.has(label)) continue;
    seenSlugs.add(slug);
    seenLabels.add(label);
    result.push(option);
  }
  return result;
};

/** The services from Payload, without repeats, ending with "Other business" (its words from Site text). */
export const baseOptionsFrom = (serviceOptions: SelectOption[], otherLabel: string): SelectOption[] => {
  const list = withoutRepeats(
    serviceOptions.map((s) => ({
      label: s.label || s.title || "",
      value: s.slug || s.value,
      slug: s.slug || s.value,
      title: s.title || s.label,
    })),
  );
  const hasOther = list.some((option) => {
    const { slug, label } = keysOf(option);
    return slug === OTHER_BUSINESS || label === "other business";
  });
  return hasOther ? list : [...list, { label: otherLabel, value: OTHER_BUSINESS, slug: OTHER_BUSINESS, title: otherLabel }];
};

/**
 * The list's value for a service named by a link or a button (by web name or by title), or null when it
 * isn't in the list. Nothing is made up: a service that isn't published picks nothing (ADR-0029 Q87).
 */
export const matchService = (detail: ServiceDetail, options: SelectOption[]): string | null => {
  const named = typeof detail === "string" ? { slug: detail, title: detail } : detail ?? {};
  const slug = normalizeKey(named.slug);
  const title = normalizeLabel(named.title);
  if (!slug && !title) return null;
  const matched = options.find((option) => {
    const keys = keysOf(option);
    return (slug && (keys.slug === slug || keys.label === normalizeLabel(named.slug))) || (title && (keys.label === title || keys.slug === normalizeKey(named.title)));
  });
  return matched ? matched.slug || matched.value : null;
};

/** The service name and web name sent with the enquiry for the chosen value. */
export const serviceForLead = (chosen: string, options: SelectOption[]) => {
  const selected = options.find((option) => (option.slug || option.value) === chosen);
  return {
    service: selected?.label || selected?.title || chosen.trim(),
    slug: selected?.slug || selected?.value || chosen.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  };
};
