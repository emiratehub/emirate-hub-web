import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGlobalSeoData } from "@/lib/sanity/api";
import { getService, getServices, getServicesPage } from "@/src/web/content";
import { pictureOf } from "@/src/web/site";
import { relatedServices, serviceDetail, servicePageFor } from "@/src/web/services";
import ServiceDetail from "@/components/services/ServiceDetail";
import StructuredData from "@/components/seo/StructuredData";
import { buildBreadcrumbSchema, buildServiceSchema } from "@/lib/seo/schemaOrg";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const [found, globalSeo] = await Promise.all([getService(id), getGlobalSeoData()]);
  const service = servicePageFor(found);

  if (!service) {
    return {
      title: "Service Not Found | Emirate Hub",
    };
  }

  const siteUrl = globalSeo.siteUrl || "https://emiratehub.ae";
  const serviceSlug = service.webName;
  const image = pictureOf(service.image)?.url;
  const canonicalUrl = `${siteUrl}/services/${serviceSlug}`;

  return {
    title: `${service.title} | Emirate Hub Dubai`,
    description: service.description ?? undefined,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${service.title} | Emirate Hub Corporate Services`,
      description: service.description ?? undefined,
      url: canonicalUrl,
      images: image ? [{ url: image, alt: service.title }] : [],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${service.title} | Emirate Hub`,
      description: service.description ?? undefined,
      images: image ? [image] : undefined,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function ServiceDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [found, all, page, globalSeo] = await Promise.all([getService(id), getServices(), getServicesPage(), getGlobalSeoData()]);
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
      <ServiceDetail service={service} relatedServices={related} />
    </main>
  );
}
