import type { Metadata } from "next";
import Link from "next/link";
import StructuredData from "@/components/seo/StructuredData";
import { notFound } from "next/navigation";
import { isWebName } from "@/src/cms/fields/web-name";
import { FiChevronRight } from "react-icons/fi";
import { getGlobalSeo, getLegalPages, getSettings } from "@/src/web/content";
import { missingMetadata, pageMetadata, siteUrl as siteAddress } from "@/src/web/seo";
import { RichTextBody } from "@/src/web/rich-text";
import { breadcrumbsFor } from "@/src/web/schema";

const ALLOWED_LEGAL_PAGES = ["privacy-policy", "terms-and-conditions"] as const;

type LegalPageSlug = (typeof ALLOWED_LEGAL_PAGES)[number];

const isAllowedLegalPage = (slug: string): slug is LegalPageSlug =>
  (ALLOWED_LEGAL_PAGES as readonly string[]).includes(slug);

async function findLegalPage(slug: string) {
  if (!isAllowedLegalPage(slug)) return null;
  const pages = await getLegalPages();
  return pages.find((page) => page.webName === slug) ?? null;
}

interface PageProps {
  params: Promise<{
    legal: string;
  }>;
}

// REQ-070: made on the first visit, then kept until something is published.
export const generateStaticParams = async () => [];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { legal } = await params;
  const [page, globalSeo] = await Promise.all([findLegalPage(legal), getGlobalSeo()]);
  return page
    ? pageMetadata(page.seo, { path: `/${page.webName}`, title: page.title }, globalSeo)
    : missingMetadata((await getSettings()).siteText?.notFound, globalSeo);
}

export default async function LegalPage({ params }: PageProps) {
  const { legal } = await params;
  const page = isWebName(legal) ? await findLegalPage(legal) : null;

  if (!page) {
    notFound();
  }
  const text = (await getSettings()).siteText;
  // REQ-076: breadcrumbs for search engines.
  const breadcrumbs = breadcrumbsFor(siteAddress(), text?.screenReader ?? {}, [{ name: page.title, path: `/${page.webName}` }]);

  return (
    <div className="bg-(--brand-warmBackground)/60 min-h-screen pt-28 sm:pt-36 pb-16 sm:pb-24">
      <StructuredData data={breadcrumbs} />
      <div className="site-container max-w-4xl mx-auto">
        <nav
          aria-label={text?.screenReader.breadcrumb}
          className="flex items-center gap-2 text-xs sm:text-sm text-gray-500 mb-6"
        >
          <Link href="/" className="hover:text-gray-900 transition-colors">
            {text?.screenReader.home}
          </Link>
          <FiChevronRight className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-primary font-semibold">{page.title}</span>
        </nav>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight mb-8">
          {page.title}
        </h1>

        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200/80 shadow-xs">
          <RichTextBody data={page.content} />
        </div>
      </div>
    </div>
  );
}
