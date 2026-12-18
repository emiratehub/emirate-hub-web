import type { Metadata } from "next";
import BlogsAndNews from "@/components/home/BlogsAndNews";
import ContactUs from "@/components/home/ContactUs";
import Questions from "@/components/common/Questions";
import Hero from "@/components/home/Hero";
import PriceCards from "@/components/home/PriceCards";
import Service from "@/components/home/Service";
import StructuredData from "@/components/seo/StructuredData";
import Testimonials from "@/components/home/Testimonials";

import { notFound } from "next/navigation";
import { whenMissing } from "@/src/web/source";

import { getBlogPage, getGlobalSeo, getHome, getPosts, getServices, getSettings, getTestimonials } from "@/src/web/content";
import { pageMetadata, siteUrl as siteAddress, titleOf } from "@/src/web/seo";
import { formChoices, homeSections } from "@/src/web/home";
import { breadcrumbsFor, pageSchema } from "@/src/web/schema";

export async function generateMetadata(): Promise<Metadata> {
  const [home, globalSeo] = await Promise.all([
    getHome(),
    getGlobalSeo(),
  ]);
  return pageMetadata(home?.seo, { path: "/", title: globalSeo.defaultSeoTitle ?? "", home: true, image: home?.hero?.images?.[0] }, globalSeo);
}

export default async function Home() {
  const [home, posts, services, testimonials, globalSeo, blogPage] = await Promise.all([
    getHome(),
    getPosts(),
    getServices(),
    getTestimonials(),
    getGlobalSeo(),
    getBlogPage(),
  ]);
  // REQ-015: never published, so there is nothing to show (no old text in its place).
  if (!home) {
    // ADR-0029 Q53: with no content source, the empty layout.
    if (whenMissing() === "empty") return null;
    notFound();
  }
  const sections = homeSections(home, { posts, testimonials, blogWords: blogPage?.words ?? null });

  // REQ-076: breadcrumbs and the page, named as its title, for search engines.
  const siteUrl = siteAddress();
  const settings = await getSettings();
  const schema = [
    breadcrumbsFor(siteUrl, settings.siteText?.screenReader ?? {}, []),
    pageSchema(siteUrl, { type: "WebPage", path: "/", name: titleOf(await generateMetadata()), description: globalSeo.defaultMetaDescription }),
  ];

  return (
    <>
      <StructuredData data={schema} />
      {sections.hero && <Hero data={sections.hero} />}
      {sections.pricing && <PriceCards data={sections.pricing} />}
      {sections.services && <Service data={sections.services} />}
      {sections.contact && <ContactUs data={sections.contact} serviceOptions={formChoices(services)} />}
      {sections.testimonials && <Testimonials data={sections.testimonials} />}
      {sections.blog && <BlogsAndNews data={sections.blog} />}
      {sections.faq && <Questions data={sections.faq} />}
    </>
  );
}
