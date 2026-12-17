import type { Metadata } from "next";
import AboutHero from "@/components/about/AboutHero";
import OurVision from "@/components/about/OurVision";
import OfficeLocationMap from "@/components/about/OfficeLocationMap";
import StructuredData from "@/components/seo/StructuredData";
import { notFound } from "next/navigation";

import { aboutSections } from "@/src/web/about";
import { getAbout, getGlobalSeo, getSettings } from "@/src/web/content";
import { headingOf, pageMetadata, siteUrl as siteAddress, titleOf } from "@/src/web/seo";
import { breadcrumbsFor, pageSchema } from "@/src/web/schema";

export async function generateMetadata(): Promise<Metadata> {
  const [about, globalSeo] = await Promise.all([getAbout(), getGlobalSeo()]);
  return pageMetadata(about?.seo, { path: "/about", title: headingOf(about?.hero) }, globalSeo);
}

export default async function AboutPage() {
  const [about, settings, globalSeo] = await Promise.all([getAbout(), getSettings(), getGlobalSeo()]);
  // REQ-015: never published, so there is nothing to show.
  if (!about) notFound();
  const sections = aboutSections(about, settings.company, settings.siteText?.footer.closed);

  // REQ-076: breadcrumbs and the page, named as its title, for search engines.
  const siteUrl = siteAddress();
  const schema = [
    breadcrumbsFor(siteUrl, settings.siteText?.screenReader ?? {}, [{ name: headingOf(about.hero), path: "/about" }]),
    pageSchema(siteUrl, { type: "AboutPage", path: "/about", name: titleOf(await generateMetadata()), description: globalSeo.organizationDescription }),
  ];

  return (
    <main>
      <StructuredData data={schema} />
      {sections.hero && <AboutHero data={sections.hero} />}
      {sections.vision && <OurVision data={sections.vision} />}
      {sections.location && <OfficeLocationMap data={sections.location} />}
    </main>
  );
}
