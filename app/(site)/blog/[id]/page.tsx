import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogDetail from "@/components/blog/BlogDetail";
import StructuredData from "@/components/seo/StructuredData";
import { getGlobalSeoData } from "@/lib/sanity/api";
import { buildArticleSchema, buildBreadcrumbSchema } from "@/lib/seo/schemaOrg";
import { postDetail, relatedPosts } from "@/src/web/blog";
import { getPost, getPosts } from "@/src/web/content";
import { pictureOf } from "@/src/web/site";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const [post, globalSeo] = await Promise.all([getPost(id), getGlobalSeoData()]);

  if (!post) {
    return {
      title: "Article Not Found | Emirate Hub",
    };
  }

  const siteUrl = globalSeo.siteUrl || "https://emiratehub.ae";
  const postSlug = post.webName;
  const image = pictureOf(post.image)?.url;
  const canonicalUrl = `${siteUrl}/blog/${postSlug}`;

  return {
    title: `${post.title} | Emirate Hub Dubai`,
    description: post.excerpt,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url: canonicalUrl,
      images: image ? [{ url: image, alt: post.title }] : [],
      type: "article",
      publishedTime: post.publishedOn ?? undefined,
      authors: post.author?.name ? [post.author.name] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: image ? [image] : undefined,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { id } = await params;
  const [current, posts, globalSeo] = await Promise.all([
    getPost(id),
    getPosts(),
    getGlobalSeoData(),
  ]);

  if (!current) {
    notFound();
  }

  const blog = postDetail(current);
  const related = relatedPosts(current, posts);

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
      <BlogDetail blog={blog} content={current.content} relatedBlogs={related} />
    </main>
  );
}
