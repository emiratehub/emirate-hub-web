import type { SelectOption } from "../../../types/common/contactForm";

/**
 * #205: how the enquiry form's service list is made and how a service sent from a link or a button is
 * chosen. Moved out of ContactForm unchanged, so it can be tested on its own.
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

const titleFrom = (slug: string) => slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * What choosing `detail` does: the value to select, the extra options to drop (matched by `drop`), and
 * an option to add first when the service isn't in the list. Null when `detail` names nothing.
 */
export const matchService = (
  detail: ServiceDetail,
  baseOptions: SelectOption[],
): { value: string; drop: { slug: string; label: string }; add?: SelectOption } | null => {
  let rawSlug = "";
  let rawTitle = "";
  if (typeof detail === "string") {
    const trimmed = detail.trim();
    rawSlug = normalizeKey(trimmed);
    rawTitle = /\s|[A-Z]/.test(trimmed) ? trimmed : titleFrom(trimmed);
  } else if (detail && typeof detail === "object") {
    rawSlug = (detail.slug || "").trim();
    rawTitle = (detail.title || "").trim();
    if (!rawSlug && rawTitle) rawSlug = normalizeKey(rawTitle);
    if (!rawTitle && rawSlug) rawTitle = titleFrom(rawSlug);
  }
  if (!rawSlug && !rawTitle) return null;

  const normSlug = normalizeKey(rawSlug);
  const normTitle = normalizeLabel(rawTitle);
  const matched = baseOptions.find((option) => {
    const { slug, label } = keysOf(option);
    return (
      (normSlug && slug === normSlug) ||
      (normTitle && label === normTitle) ||
      (normSlug && label === normalizeLabel(rawSlug)) ||
      (normTitle && slug === normalizeKey(rawTitle))
    );
  });
  if (matched) return { value: matched.slug || matched.value, drop: { slug: normSlug, label: normTitle } };

  const label = rawTitle || titleFrom(rawSlug);
  return {
    value: normSlug,
    drop: { slug: normSlug, label: normalizeLabel(label) },
    add: { label, value: normSlug, slug: normSlug, title: label },
  };
};

/** Applies a `matchService` result to the extra options. */
export const nextCustomOptions = (previous: SelectOption[], { drop, add }: NonNullable<ReturnType<typeof matchService>>) => [
  ...(add ? [add] : []),
  ...previous.filter((option) => {
    const { slug, label } = keysOf(option);
    return slug !== drop.slug && label !== drop.label;
  }),
];

/** The service name and web name sent with the enquiry for the chosen value. */
export const serviceForLead = (chosen: string, options: SelectOption[]) => {
  const selected = options.find((option) => (option.slug || option.value) === chosen);
  return {
    service: selected?.label || selected?.title || chosen.trim(),
    slug: selected?.slug || selected?.value || chosen.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  };
};
