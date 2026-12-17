import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isWebName } from "@/src/cms/fields/web-name";
import BlogDetail from "@/components/blog/BlogDetail";
import StructuredData from "@/components/seo/StructuredData";
import { postDetail, relatedPosts } from "@/src/web/blog";
import { getBlogPage, getGlobalSeo, getPost, getPosts, getSettings } from "@/src/web/content";
import { missingMetadata, postMetadata, siteUrl as siteAddress } from "@/src/web/seo";
import { articleSchema as articleSchema_, breadcrumbsFor } from "@/src/web/schema";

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
  // C2: an address that can't be a web name is turned away before anything is read.
  if (!isWebName(id)) notFound();
  const [current, posts, page, settings] = await Promise.all([
    getPost(id),
    getPosts(),
    getBlogPage(),
    getSettings(),
  ]);

  if (!current) {
    notFound();
  }

  const words = page?.words ?? null;
  const blog = postDetail(current, words?.minRead ?? "");
  const related = relatedPosts(current, posts, words?.minRead ?? "");

  // REQ-076: breadcrumbs and the post, for search engines.
  const siteUrl = siteAddress();
  const path = settings.siteText?.screenReader;
  const breadcrumbSchema = breadcrumbsFor(siteUrl, path ?? {}, [
    { name: path?.blog ?? "", path: "/blog" },
    { name: current.title, path: `/blog/${current.webName}` },
  ]);
  const articleSchema = articleSchema_(siteUrl, {
    webName: current.webName,
    title: current.title,
    excerpt: current.excerpt,
    image: blog.image?.url,
    publishedOn: current.publishedOn,
    updatedAt: current.updatedAt,
    author: typeof current.author === 'object' ? current.author?.name : undefined,
  });

  return (
    <main>
      <StructuredData data={[breadcrumbSchema, articleSchema]} />
      <BlogDetail blog={blog} content={current.content} relatedBlogs={related} words={words} path={settings.siteText?.screenReader ?? null} linkedInLabel={settings.siteText?.footer.linkedin} />
    </main>
  );
}
