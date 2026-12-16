import type { Metadata } from "next";
import BlogFeed from "@/components/blog/BlogFeed";
import StructuredData from "@/components/seo/StructuredData";
import { getBlogSeoData, getGlobalSeoData } from "@/lib/sanity/api";
import { generatePageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/schemaOrg";
import { blogSections } from "@/src/web/blog";
import { getBlogPage, getPosts } from "@/src/web/content";

export async function generateMetadata(): Promise<Metadata> {
  const [blogSeo, globalSeo] = await Promise.all([
    getBlogSeoData(),
    getGlobalSeoData(),
  ]);
  return generatePageMetadata(blogSeo, globalSeo, "/blog");
}

export default async function BlogPage() {
  const [page, posts, globalSeo] = await Promise.all([
    getBlogPage(),
    getPosts(),
    getGlobalSeoData(),
  ]);
  const { hero, list } = blogSections(page, posts);

  const siteUrl = globalSeo.siteUrl || "https://emiratehub.ae";
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: `${siteUrl}/` },
    { name: "Blog", url: `${siteUrl}/blog` },
  ]);

  const blogListingSchema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${siteUrl}/blog/#blog`,
    url: `${siteUrl}/blog`,
    name: "Business Insights & Advisory Blog | Emirate Hub Dubai",
    description: globalSeo.defaultMetaDescription,
    publisher: {
      "@id": `${siteUrl}/#organization`,
    },
    blogPost: list.blogs.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      url: `${siteUrl}/blog/${post.slug || post.id}`,
      datePublished: post.date || undefined,
    })),
  };

  return (
    <main>
      <StructuredData data={[breadcrumbSchema, blogListingSchema]} />
      <BlogFeed heroData={hero} blogsData={list} />
    </main>
  );
}
