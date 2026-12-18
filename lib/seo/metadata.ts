import type { Metadata } from "next";
import { PageSeoData, GlobalSeoData } from "@/types/seo";

export function generatePageMetadata(
  pageSeo: PageSeoData,
  globalSeo: GlobalSeoData,
  fallbackRoute: string
): Metadata {
  const siteUrl = globalSeo.siteUrl || "https://emiratehub.ae";
  const rawCanonical = pageSeo.canonicalUrl || `${siteUrl}${fallbackRoute}`;
  const canonical = rawCanonical.startsWith("http") ? rawCanonical : `${siteUrl}${rawCanonical}`;

  const title = pageSeo.seoTitle || globalSeo.defaultSeoTitle || globalSeo.siteName || "";
  const description = pageSeo.metaDescription || globalSeo.defaultMetaDescription;

  const ogTitle = pageSeo.ogTitle || title;
  const ogDescription = pageSeo.ogDescription || description;
  const ogImage = pageSeo.ogImage || globalSeo.defaultOgImage;
  const ogImageAlt = title;


  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      siteName: globalSeo.siteName,
      locale: globalSeo.locale || "en_AE",
      type: "website",
      images: ogImage
        ? [
            {
              url: ogImage,
              alt: ogImageAlt,
              width: 1200,
              height: 630,
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: ogImage ? [ogImage] : undefined,
    },
    robots: {
      index: !pageSeo.noIndex,
      follow: !pageSeo.noFollow,
      googleBot: {
        index: !pageSeo.noIndex,
        follow: !pageSeo.noFollow,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}
