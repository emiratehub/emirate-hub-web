import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import PageLoader from "@/components/common/PageLoader";
import Analytics from "@/components/analytics/Analytics";
import ConsentBanner from "@/components/consent/ConsentBanner";
import { SiteTextProvider } from "@/components/common/SiteText";
import StructuredData from "@/components/seo/StructuredData";
import PreviewBar from "@/components/common/PreviewBar";
import { getGlobalSeo, getLegalPages, getPosts, getSettings, isPreviewing } from "@/src/web/content";
import { globalSeoFrom, siteUrl } from "@/src/web/seo";
import { brandStyle } from "@/src/web/brand";
import { trackingIds } from "@/src/web/consent";
import { siteData } from "@/src/web/site";
import { buildOrganizationSchema, buildWebSiteSchema } from "@/lib/seo/schemaOrg";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// REQ-070 (ADR-0029 Q12, Q40): pages are made in advance and kept until something is published. Nothing
// here depends on the visitor: the cookie answer is read in the browser.

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const globalSeo = await getGlobalSeo();
  const site = globalSeo.siteUrl ?? siteUrl();
  const defaultTitle = globalSeo.defaultSeoTitle || "Emirate Hub";
  return {
    metadataBase: new URL(site),
    title: { absolute: defaultTitle },
    description: globalSeo.defaultMetaDescription,
    alternates: { canonical: site },
    openGraph: {
      title: defaultTitle,
      description: globalSeo.defaultMetaDescription,
      url: site,
      siteName: globalSeo.siteName,
      locale: globalSeo.locale,
      type: "website",
      images: globalSeo.defaultOgImage ? [{ url: globalSeo.defaultOgImage, alt: defaultTitle, width: 1200, height: 630 }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: globalSeo.defaultMetaDescription,
      images: globalSeo.defaultOgImage ? [globalSeo.defaultOgImage] : undefined,
    },
    appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: globalSeo.siteName },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, legalPages, posts, previewing] = await Promise.all([
    getSettings(),
    getLegalPages(),
    getPosts(),
    isPreviewing(),
  ]);
  const site = siteData(settings, { legalPages, hasPosts: posts.length > 0 });
  const tracking = trackingIds(settings.searchTracking);

  const globalSeo = globalSeoFrom(settings);
  const organizationSchema = buildOrganizationSchema(globalSeo);
  const webSiteSchema = buildWebSiteSchema(globalSeo);

  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased bg-black`}
      style={brandStyle(settings.brand) as React.CSSProperties}
    >
      <head>
        <meta name="theme-color" content="#000000" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />

      </head>
      <body className="min-h-full flex flex-col bg-white">
        <Analytics ids={tracking} />
        <StructuredData data={[organizationSchema, webSiteSchema]} />
        <PageLoader />
        <SiteTextProvider text={settings.siteText}>
          {site && <Navbar data={site} />}
          <main>{children}</main>
          {site && <Footer data={site} />}
          <ConsentBanner />
        </SiteTextProvider>
        {previewing && <PreviewBar serverURL={process.env.SITE_URL ?? ""} />}
      </body>
    </html>
  );
}
