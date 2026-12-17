import type { MetadataRoute } from "next";

import { getLegalPages, getPosts, getServices } from "@/src/web/content";
import { siteUrl, sitemapFor } from "@/src/web/seo";

// REQ-030: made from what is published, and remade when something is published, like the pages (REQ-070).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, posts, legalPages] = await Promise.all([getServices(), getPosts(), getLegalPages()]);
  return sitemapFor(siteUrl(), { services, posts, legalPages });
}
