import type { MetadataRoute } from "next";

import { robotsFor, siteUrl } from "@/src/web/seo";

// REQ-030: answers 200 (it answered 405 before, F1).
export default function robots(): MetadataRoute.Robots {
  return robotsFor(siteUrl());
}
