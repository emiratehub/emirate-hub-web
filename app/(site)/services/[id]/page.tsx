import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGlobalSeo, getService, getServices, getServicesPage, getSettings } from "@/src/web/content";
import { missingMetadata, serviceMetadata } from "@/src/web/seo";
import { relatedServices, serviceDetail, servicePageFor } from "@/src/web/services";
import ServiceDetail from "@/components/services/ServiceDetail";
import StructuredData from "@/components/seo/StructuredData";
import { buildBreadcrumbSchema, buildServiceSchema } from "@/lib/seo/schemaOrg";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

// REQ-070: made on the first visit, then kept until something is published.
export const generateStaticParams = async () => [];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const [found, globalSeo] = await Promise.all([getService(id), getGlobalSeo()]);
  const service = servicePageFor(found);
  return service ? serviceMetadata(service, globalSeo) : missingMetadata((await getSettings()).siteText?.notFound, globalSeo);
}

export default async function ServiceDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [found, all, page, globalSeo] = await Promise.all([getService(id), getServices(), getServicesPage(), getGlobalSeo()]);
  const current = servicePageFor(found);
  // Offers, drafts, unknown names and a services page never published: the normal 404.
  if (!current || !page) {
    notFound();
  }
  const service = serviceDetail(current, page.words);

  const siteUrl = globalSeo.siteUrl || "https://emiratehub.ae";
  const serviceSlug = service.slug || service.id || id;
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: `${siteUrl}/` },
    { name: "Services", url: `${siteUrl}/services` },
    { name: service.title, url: `${siteUrl}/services/${serviceSlug}` },
  ]);

  const serviceSchema = buildServiceSchema(service, globalSeo);
  const related = relatedServices(current, all, page.words);

  return (
    <main>
      <StructuredData data={[breadcrumbSchema, serviceSchema]} />
      <ServiceDetail service={service} relatedServices={related} words={page.words} />
    </main>
  );
}
