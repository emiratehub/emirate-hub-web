/**
 * #293 (Plan v2): the visitor's own address. nginx adds it as the last entry of X-Forwarded-For;
 * earlier entries come from the visitor's side and can't be trusted.
 */
export function visitorAddress(req: Request): string | undefined {
  const forwarded = (req.headers.get("x-forwarded-for") || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return forwarded.at(-1) || undefined;
}

/**
 * #293 (Plan v2, REQ-043): headers that tell the CRM the enquiry comes from this website. With the key the
 * CRM adds a service it hasn't seen yet instead of refusing the enquiry, and counts its request limit per
 * visitor instead of for everybody together.
 */
export function crmHeaders(req: Request): Record<string, string> {
  const key = process.env.CRM_LEAD_KEY;
  const visitor = visitorAddress(req);
  return {
    ...(key && { "x-website-key": key }),
    ...(key && visitor && { "x-visitor-ip": visitor }),
  };
}
