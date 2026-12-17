import type { MetadataRoute } from "next";

import { getGlobalSeo } from "@/src/web/content";
import { robotsFor, siteUrl } from "@/src/web/seo";

// REQ-030: answers 200 (it answered 405 before, F1).
// REQ-073 (ADR-0029 Q16): search engines come in only on the live site (SITE_ENV=live).
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { keepOut = [] } = await getGlobalSeo();
  return robotsFor(siteUrl(), { live: process.env.SITE_ENV === "live", keepOut });
}
