import type { MetadataRoute } from "next";

import { getAbout, getBlogPage, getHome, getLegalPages, getPosts, getServices, getServicesPage } from "@/src/web/content";
import { siteUrl, sitemapFor } from "@/src/web/seo";

// REQ-030: made from what is published, and remade when something is published, like the pages (REQ-070).
// REQ-074: pages and items with "Show in sitemap" unticked, or hidden from search, are left out.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, posts, legalPages, home, about, servicesPage, blog] = await Promise.all([
    getServices(),
    getPosts(),
    getLegalPages(),
    getHome(),
    getAbout(),
    getServicesPage(),
    getBlogPage(),
  ]);
  return sitemapFor(siteUrl(), { services, posts, legalPages, pages: { home, about, services: servicesPage, blog } });
}
