import type { Metadata } from "next";
import ServicesHero from "@/components/services/ServicesHero";
import ServicesList from "@/components/services/ServicesList";
import AdditionalServices from "@/components/services/AdditionalServices";
import Questions from "@/components/common/Questions";
import ServicesCta from "@/components/services/ServicesCta";
import StructuredData from "@/components/seo/StructuredData";
import { notFound } from "next/navigation";
import { whenMissing } from "@/src/web/source";

import { getGlobalSeo, getServices, getServicesPage, getSettings } from "@/src/web/content";
import { headingOf, pageMetadata, siteUrl as siteAddress, titleOf } from "@/src/web/seo";
import { servicesSections } from "@/src/web/services";
import { breadcrumbsFor, pageSchema } from "@/src/web/schema";

export async function generateMetadata(): Promise<Metadata> {
  const [page, globalSeo] = await Promise.all([getServicesPage(), getGlobalSeo()]);
  return pageMetadata(page?.seo, { path: "/services", title: headingOf(page?.hero), image: page?.hero?.picture }, globalSeo);
}

export default async function ServicesPage() {
  const [page, services, settings, globalSeo] = await Promise.all([
    getServicesPage(),
    getServices(),
    getSettings(),
    getGlobalSeo(),
  ]);
  // REQ-015: never published, so there is nothing to show.
  if (!page) {
    // ADR-0029 Q53: with no content source, the empty layout.
    if (whenMissing() === "empty") return null;
    notFound();
  }
  const sections = servicesSections(page, services, settings.company, settings.siteText?.screenReader);

  // REQ-076: breadcrumbs and the page, named as its title, with its list of services, for search engines.
  const siteUrl = siteAddress();
  const breadcrumbSchema = breadcrumbsFor(siteUrl, settings.siteText?.screenReader ?? {}, [
    { name: settings.siteText?.screenReader.services ?? "", path: "/services" },
  ]);
  const collectionSchema = {
    ...pageSchema(siteUrl, { type: "CollectionPage", path: "/services", name: titleOf(await generateMetadata()), description: globalSeo.defaultMetaDescription }),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: sections.list.map((srv, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: srv.title,
        url: `${siteUrl}/services/${srv.slug || srv.id}`,
      })),
    },
  };

  return (
    <>
      <StructuredData data={[breadcrumbSchema, collectionSchema]} />
      {sections.hero && <ServicesHero data={sections.hero} />}
      <ServicesList services={sections.list} enquireButton={page.words.enquireButton} detailsButton={page.words.detailsButton} />
      {sections.additional && <AdditionalServices data={sections.additional} />}
      {sections.faq && <Questions data={sections.faq} />}
      {sections.cta && <ServicesCta data={sections.cta} />}
    </>
  );
}
