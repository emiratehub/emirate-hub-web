import type { Metadata } from "next";
import BlogFeed from "@/components/blog/BlogFeed";
import StructuredData from "@/components/seo/StructuredData";
import { buildBreadcrumbSchema } from "@/lib/seo/schemaOrg";
import { blogSections } from "@/src/web/blog";
import { getBlogPage, getGlobalSeo, getPosts } from "@/src/web/content";
import { pageMetadata } from "@/src/web/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [page, globalSeo] = await Promise.all([getBlogPage(), getGlobalSeo()]);
  return pageMetadata(page?.seo, { path: "/blog", title: "Blog" }, globalSeo);
}

export default async function BlogPage() {
  const [page, posts, globalSeo] = await Promise.all([
    getBlogPage(),
    getPosts(),
    getGlobalSeo(),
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
