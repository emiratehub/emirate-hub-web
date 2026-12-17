import type { Metadata } from "next";
import AboutHero from "@/components/about/AboutHero";
import OurVision from "@/components/about/OurVision";
import OfficeLocationMap from "@/components/about/OfficeLocationMap";
import StructuredData from "@/components/seo/StructuredData";
import { notFound } from "next/navigation";

import { aboutSections } from "@/src/web/about";
import { getAbout, getGlobalSeo, getSettings } from "@/src/web/content";
import { headingOf, pageMetadata } from "@/src/web/seo";
import { buildBreadcrumbSchema } from "@/lib/seo/schemaOrg";

export async function generateMetadata(): Promise<Metadata> {
  const [about, globalSeo] = await Promise.all([getAbout(), getGlobalSeo()]);
  return pageMetadata(about?.seo, { path: "/about", title: headingOf(about?.hero) }, globalSeo);
}

export default async function AboutPage() {
  const [about, settings, globalSeo] = await Promise.all([getAbout(), getSettings(), getGlobalSeo()]);
  // REQ-015: never published, so there is nothing to show.
  if (!about) notFound();
  const sections = aboutSections(about, settings.company, settings.siteText?.footer.closed);

  const siteUrl = globalSeo.siteUrl || "https://emiratehub.ae";
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: `${siteUrl}/` },
    { name: "About Us", url: `${siteUrl}/about` },
  ]);

  const aboutPageSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${siteUrl}/about/#webpage`,
    url: `${siteUrl}/about`,
    name: "About Emirate Hub | Certified UAE Corporate Advisory & Setup",
    description: globalSeo.organizationDescription,
    isPartOf: {
      "@id": `${siteUrl}/#website`,
    },
    about: {
      "@id": `${siteUrl}/#organization`,
    },
  };

  return (
    <main>
      <StructuredData data={[breadcrumbSchema, aboutPageSchema]} />
      {sections.hero && <AboutHero data={sections.hero} />}
      {sections.vision && <OurVision data={sections.vision} />}
      {sections.location && <OfficeLocationMap data={sections.location} />}
    </main>
  );
}
