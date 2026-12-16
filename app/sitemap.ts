import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { getLegalPages, getPosts, getServices } from "@/src/web/content";
import { siteUrl, sitemapFor } from "@/src/web/seo";

// REQ-030: built on each visit from what is published, like the pages.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [services, posts, legalPages] = await Promise.all([getServices(), getPosts(), getLegalPages()]);
  return sitemapFor(siteUrl(), { services, posts, legalPages });
}
