import type { Metadata } from "next";
import BlogFeed from "@/components/blog/BlogFeed";
import StructuredData from "@/components/seo/StructuredData";
import { blogSections } from "@/src/web/blog";
import { getBlogPage, getGlobalSeo, getPosts, getSettings } from "@/src/web/content";
import { headingOf, pageMetadata, siteUrl as siteAddress, titleOf } from "@/src/web/seo";
import { breadcrumbsFor, pageSchema } from "@/src/web/schema";

export async function generateMetadata(): Promise<Metadata> {
  const [page, globalSeo] = await Promise.all([getBlogPage(), getGlobalSeo()]);
  return pageMetadata(page?.seo, { path: "/blog", title: headingOf(page?.hero) }, globalSeo);
}

export default async function BlogPage() {
  const [page, posts, globalSeo, settings] = await Promise.all([
    getBlogPage(),
    getPosts(),
    getGlobalSeo(),
    getSettings(),
  ]);
  const path = settings.siteText?.screenReader;
  const { hero, list } = blogSections(page, posts, { home: path?.home ?? "", blog: path?.blog ?? "" });

  // REQ-076: breadcrumbs and the blog, named as its title, with its posts, for search engines.
  const siteUrl = siteAddress();
  const breadcrumbSchema = breadcrumbsFor(siteUrl, path ?? {}, [{ name: path?.blog ?? "", path: "/blog" }]);
  const blogListingSchema = {
    ...pageSchema(siteUrl, { type: "Blog", path: "/blog", name: titleOf(await generateMetadata()), description: globalSeo.defaultMetaDescription }),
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
      <BlogFeed heroData={hero} blogsData={list} words={page?.words ?? null} />
    </main>
  );
}
