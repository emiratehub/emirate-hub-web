import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isWebName } from "@/src/cms/fields/web-name";
import { getGlobalSeo, getService, getServices, getServicesPage, getSettings } from "@/src/web/content";
import { missingMetadata, serviceMetadata, siteUrl as siteAddress } from "@/src/web/seo";
import { relatedServices, serviceDetail, servicePageFor } from "@/src/web/services";
import ServiceDetail from "@/components/services/ServiceDetail";
import StructuredData from "@/components/seo/StructuredData";
import { breadcrumbsFor, serviceSchema as serviceSchema_ } from "@/src/web/schema";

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
  // C2: an address that can't be a web name is turned away before anything is read.
  if (!isWebName(id)) notFound();
  const [found, all, page, settings] = await Promise.all([getService(id), getServices(), getServicesPage(), getSettings()]);
  const current = servicePageFor(found);
  // Offers, drafts, unknown names and a services page never published: the normal 404.
  if (!current || !page) {
    notFound();
  }
  const service = serviceDetail(current, page.words);

  // REQ-076: breadcrumbs and the service, for search engines.
  const siteUrl = siteAddress();
  const path = settings.siteText?.screenReader;
  const breadcrumbSchema = breadcrumbsFor(siteUrl, path ?? {}, [
    { name: path?.services ?? "", path: "/services" },
    { name: current.title, path: `/services/${current.webName}` },
  ]);
  const serviceSchema = serviceSchema_(
    siteUrl,
    { webName: current.webName, title: current.title, description: current.description, image: service.image?.url },
    settings.searchTracking?.business?.areas ?? [],
  );
  const related = relatedServices(current, all, page.words);

  return (
    <main>
      <StructuredData data={[breadcrumbSchema, serviceSchema]} />
      <ServiceDetail service={service} relatedServices={related} words={page.words} />
    </main>
  );
}
