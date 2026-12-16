import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import PageLoader from "@/components/common/PageLoader";
import { AnalyticsHead, AnalyticsBody } from "@/components/analytics/Analytics";
import ConsentBanner from "@/components/consent/ConsentBanner";
import StructuredData from "@/components/seo/StructuredData";
import PreviewBar from "@/components/common/PreviewBar";
import { getGlobalSeo, getLegalPages, getPosts, getSettings, isPreviewing } from "@/src/web/content";
import { globalSeoFrom, siteUrl } from "@/src/web/seo";
import { brandStyle } from "@/src/web/brand";
import { CONSENT_COOKIE, readConsent, trackingFor, trackingIds } from "@/src/web/consent";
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

// ADR-0026 W1: pages are put together on each visit from the content cache. The build has no
// database, so nothing here can be made in advance.
export const dynamic = "force-dynamic";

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
  // Built on each visit, also for addresses that match nothing (see `dynamic` above).
  await connection();
  const [settings, legalPages, posts, previewing] = await Promise.all([
    getSettings(),
    getLegalPages(),
    getPosts(),
    isPreviewing(),
  ]);
  const site = siteData(settings, { legalPages, hasPosts: posts.length > 0 });
  const consent = readConsent((await cookies()).get(CONSENT_COOKIE)?.value);
  const tracking = trackingFor(consent, trackingIds(settings.searchTracking));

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
        <AnalyticsHead ids={tracking} />
        <meta name="theme-color" content="#000000" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />

      </head>
      <body className="min-h-full flex flex-col bg-white">
        <AnalyticsBody ids={tracking} />
        <StructuredData data={[organizationSchema, webSiteSchema]} />
        <PageLoader />
        {site && <Navbar data={site} />}
        <main>{children}</main>
        {site && <Footer data={site} />}
        <ConsentBanner answered={consent !== null} />
        {previewing && <PreviewBar serverURL={process.env.SITE_URL ?? ""} />}
      </body>
    </html>
  );
}
