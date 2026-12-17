import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogDetail from "@/components/blog/BlogDetail";
import StructuredData from "@/components/seo/StructuredData";
import { buildArticleSchema, buildBreadcrumbSchema } from "@/lib/seo/schemaOrg";
import { postDetail, relatedPosts } from "@/src/web/blog";
import { getBlogPage, getGlobalSeo, getPost, getPosts, getSettings } from "@/src/web/content";
import { missingMetadata, postMetadata } from "@/src/web/seo";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

// REQ-070: made on the first visit, then kept until something is published.
export const generateStaticParams = async () => [];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const [post, globalSeo] = await Promise.all([getPost(id), getGlobalSeo()]);
  return post ? postMetadata(post, globalSeo) : missingMetadata((await getSettings()).siteText?.notFound, globalSeo);
}

export default async function BlogPostPage({ params }: PageProps) {
  const { id } = await params;
  const [current, posts, globalSeo, page, settings] = await Promise.all([
    getPost(id),
    getPosts(),
    getGlobalSeo(),
    getBlogPage(),
    getSettings(),
  ]);

  if (!current) {
    notFound();
  }

  const words = page?.words ?? null;
  const blog = postDetail(current, words?.minRead ?? "");
  const related = relatedPosts(current, posts, words?.minRead ?? "");

  const siteUrl = globalSeo.siteUrl || "https://emiratehub.ae";
  const postSlug = blog.slug || blog.id;

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: `${siteUrl}/` },
    { name: "Blog", url: `${siteUrl}/blog` },
    { name: blog.title, url: `${siteUrl}/blog/${postSlug}` },
  ]);

  const articleSchema = buildArticleSchema(
    { ...blog, _createdAt: current.createdAt, _updatedAt: current.updatedAt },
    globalSeo,
  );

  return (
    <main>
      <StructuredData data={[breadcrumbSchema, articleSchema]} />
      <BlogDetail blog={blog} content={current.content} relatedBlogs={related} words={words} path={settings.siteText?.screenReader ?? null} />
    </main>
  );
}
