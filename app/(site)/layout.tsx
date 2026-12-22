import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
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
import { brandIcons, siteMetadata, siteUrl } from "@/src/web/seo";
import { brandStyle } from "@/src/web/brand";
import { consentScript, trackingIds } from "@/src/web/consent";
import { siteData } from "@/src/web/site";
import { businessSchema, webSiteSchema } from "@/src/web/schema";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// REQ-070 (ADR-0029 Q12, Q40): pages are made in advance and kept until something is published. Nothing
// here depends on the visitor: the cookie answer is read in the browser.

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// REQ-075: the site-wide search defaults, from Search and tracking. REQ-077: the icon, from Brand.
export async function generateMetadata(): Promise<Metadata> {
  const [globalSeo, settings] = await Promise.all([getGlobalSeo(), getSettings()]);
  return siteMetadata(globalSeo, brandIcons(settings));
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

  // REQ-076: the business and the website, for search engines, on every page.
  const address = siteUrl();
  const business = businessSchema(settings, address);
  const webSite = webSiteSchema(address, settings.searchTracking?.siteName || settings.company?.name || undefined);

  return (
    <html
      lang="en"
      // #252: consentScript marks the page before React starts, so React mustn't treat that as a mismatch.
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased bg-black`}
      style={brandStyle(settings.brand) as React.CSSProperties}
    >
      <head>
        <meta name="theme-color" content="#000000" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <script dangerouslySetInnerHTML={{ __html: consentScript }} />

      </head>
      <body className="min-h-full flex flex-col bg-white">
        <Analytics ids={tracking} />
        <StructuredData data={[business, webSite]} />
        <SiteTextProvider text={settings.siteText}>
          {/* #200: keyboard users can jump past the header. */}
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-gray-900 focus:shadow-lg focus:outline-2 focus:outline-primary">
            {settings.siteText?.header.skipLink}
          </a>
          <PageLoader />
          {site && <Navbar data={site} />}
          <main id="main" tabIndex={-1} className="outline-none">{children}</main>
          {site && <Footer data={site} />}
          <ConsentBanner />
        </SiteTextProvider>
        {previewing && <PreviewBar serverURL={process.env.SITE_URL ?? ""} />}
      </body>
    </html>
  );
}
