import type { Metadata } from "next";
import ServicesHero from "@/components/services/ServicesHero";
import ServicesList from "@/components/services/ServicesList";
import AdditionalServices from "@/components/services/AdditionalServices";
import ServicesFaq from "@/components/services/Faq";
import ServicesCta from "@/components/services/ServicesCta";
import StructuredData from "@/components/seo/StructuredData";
import { notFound } from "next/navigation";

import { getGlobalSeo, getServices, getServicesPage, getSettings } from "@/src/web/content";
import { headingOf, pageMetadata } from "@/src/web/seo";
import { servicesSections } from "@/src/web/services";
import { buildBreadcrumbSchema } from "@/lib/seo/schemaOrg";

export async function generateMetadata(): Promise<Metadata> {
  const [page, globalSeo] = await Promise.all([getServicesPage(), getGlobalSeo()]);
  return pageMetadata(page?.seo, { path: "/services", title: headingOf(page?.hero) }, globalSeo);
}

export default async function ServicesPage() {
  const [page, services, settings, globalSeo] = await Promise.all([
    getServicesPage(),
    getServices(),
    getSettings(),
    getGlobalSeo(),
  ]);
  // REQ-015: never published, so there is nothing to show.
  if (!page) notFound();
  const sections = servicesSections(page, services, settings.company);

  const siteUrl = globalSeo.siteUrl || "https://emiratehub.ae";
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: `${siteUrl}/` },
    { name: "Services", url: `${siteUrl}/services` },
  ]);

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${siteUrl}/services/#webpage`,
    url: `${siteUrl}/services`,
    name: "Corporate Services & Solutions | Emirate Hub Dubai",
    description: globalSeo.defaultMetaDescription,
    isPartOf: {
      "@id": `${siteUrl}/#website`,
    },
    about: {
      "@id": `${siteUrl}/#organization`,
    },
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
    <main>
      <StructuredData data={[breadcrumbSchema, collectionSchema]} />
      {sections.hero && <ServicesHero data={sections.hero} />}
      <ServicesList services={sections.list} enquireButton={page.words.enquireButton} />
      {sections.additional && <AdditionalServices data={sections.additional} />}
      {sections.faq && <ServicesFaq data={sections.faq} />}
      {sections.cta && <ServicesCta data={sections.cta} />}
    </main>
  );
}
