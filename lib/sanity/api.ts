import { sanityFetch } from "./client";
import {
  HOME_HERO_QUERY,
  HOME_PRICING_QUERY,
  HOME_SERVICES_QUERY,
  HOME_CONTACT_QUERY,
  HOME_BLOGS_QUERY,
  HOME_FAQ_QUERY,
  HOME_TESTIMONIALS_QUERY,
  ABOUT_HERO_QUERY,
  ABOUT_VISION_QUERY,
  ABOUT_LOCATION_QUERY,
  SERVICES_HERO_QUERY,
  CORPORATE_SERVICES_QUERY,
  CORPORATE_SERVICE_BY_SLUG_QUERY,
  ADDITIONAL_SERVICES_QUERY,
  SERVICES_FAQ_QUERY,
  SERVICES_CTA_QUERY,
  BLOG_HERO_QUERY,
  BLOG_SETTINGS_QUERY,
  BLOG_POSTS_QUERY,
  BLOG_POST_BY_SLUG_QUERY,
  NAVBAR_QUERY,
  FOOTER_QUERY,
  CONTACT_CONFIG_QUERY,
  SERVICES_SELECT_OPTIONS_QUERY,
  GLOBAL_SEO_QUERY,
  HOME_SEO_QUERY,
  ABOUT_SEO_QUERY,
  SERVICES_SEO_QUERY,
  BLOG_SEO_QUERY,
  CONTACT_SEO_QUERY,
  SITEMAP_SERVICES_QUERY,
  SITEMAP_BLOGS_QUERY,
} from "./queries";

import { GlobalSeoData, PageSeoData } from "@/types/seo";
import {
  DEFAULT_GLOBAL_SEO,
  DEFAULT_HOME_SEO,
  DEFAULT_ABOUT_SEO,
  DEFAULT_SERVICES_SEO,
  DEFAULT_BLOG_SEO,
  DEFAULT_CONTACT_SEO,
} from "./seoDefaults";

// Fallback static JSON imports
import defaultHeroData from "@/data/home/hero.json";
import defaultPricingData from "@/data/home/pricing.json";
import defaultServiceData from "@/data/home/service.json";
import defaultTestimonialsData from "@/data/home/testimonials.json";
import defaultBlogData from "@/data/home/blog.json";
import defaultAboutHeroData from "@/data/about/aboutHero.json";
import defaultVisionData from "@/data/about/vision.json";
import defaultLocationData from "@/data/about/location.json";
import defaultServicesListData from "@/data/service/servicesList.json";
import defaultAdditionalServicesData from "@/data/service/additionalServices.json";
import defaultServiceFaqData from "@/data/service/faq.json";
import defaultBlogHeroData from "@/data/blog/blogHero.json";
import defaultBlogsData from "@/data/blog/blogsData.json";

// Type imports
import { HeroData } from "@/types/home/hero";
import { PricingData } from "@/types/home/pricing";
import { HomeServiceData } from "@/types/home/service";
import { HomeBlogData, HomeBlogCard } from "@/types/home/blog";
import { HomeContactData } from "@/types/home/contact";
import { HomeFaqData } from "@/types/home/faq";
import { TestimonialsData } from "@/types/home/testimonials";
import { AboutHeroData } from "@/types/about/aboutHero";
import { VisionData } from "@/types/about/vision";
import { LocationData } from "@/types/about/location";
import { BlogHeroData } from "@/types/blog/blogHero";
import { BlogPost, BlogsPageData } from "@/types/blog/blog";
import { NavbarData } from "@/types/common/navbar";
import { FooterData } from "@/types/common/footer";
import { AdditionalServicesData } from "@/types/service/additionalServices";
import { FaqData } from "@/types/service/faq";
import { ServicesHeroData } from "@/types/service/servicesHero";
import { ServiceDetailData } from "@/lib/services";

// ==========================================
// HOME PAGE FETCHERS
// ==========================================

export async function getHomeHeroData(): Promise<HeroData> {
  const data = await sanityFetch<HeroData>({
    query: HOME_HERO_QUERY,
    tags: ["emirateHomeHero"],
  });
  if (data && data.active !== false && data.heading) {
    return data;
  }
  return defaultHeroData as unknown as HeroData;
}

export async function getHomePricingData(): Promise<PricingData> {
  const data = await sanityFetch<PricingData>({
    query: HOME_PRICING_QUERY,
    tags: ["emirateHomePricing"],
  });
  if (data && data.active !== false && data.cards?.length) {
    return data;
  }
  return defaultPricingData as unknown as PricingData;
}

export async function getHomeServicesData(): Promise<HomeServiceData> {
  const data = await sanityFetch<HomeServiceData>({
    query: HOME_SERVICES_QUERY,
    tags: ["emirateHomeServices"],
  });
  if (data && data.active !== false && data.services?.length) {
    return data;
  }
  return defaultServiceData as unknown as HomeServiceData;
}

export async function getHomeContactData(): Promise<HomeContactData | null> {
  const data = await sanityFetch<HomeContactData>({
    query: HOME_CONTACT_QUERY,
    tags: ["emirateHomeContact"],
  });
  return data;
}

export interface ServiceSelectOption {
  label: string;
  title: string;
  value: string;
  slug: string;
}

export async function getServicesSelectOptions(): Promise<ServiceSelectOption[]> {
  const data = await sanityFetch<ServiceSelectOption[]>({
    query: SERVICES_SELECT_OPTIONS_QUERY,
    tags: ["emirateCorporateService"],
  });
  if (data && data.length > 0) {
    return data;
  }
  return defaultServicesListData.services.map((s: { id: string; title: string; slug?: string }) => ({
    label: s.title,
    title: s.title,
    value: s.slug || s.id,
    slug: s.slug || s.id,
  }));
}

type HomeBlogSource = HomeBlogData & {
  featuredBlogs?: (HomeBlogCard & { _id: string; slug?: string })[] | null;
};

export async function getHomeBlogSectionData(): Promise<HomeBlogData> {
  const data = await sanityFetch<HomeBlogSource>({
    query: HOME_BLOGS_QUERY,
    tags: ["emirateHomeBlogSection"],
  });
  if (data && data.active !== false) {
    let cards: HomeBlogCard[] = [];
    if (Array.isArray(data.featuredBlogs) && data.featuredBlogs.length > 0) {
      cards = data.featuredBlogs
        .filter((b) => b && b.active !== false)
        .map((b) => ({
          id: b.id || b.slug || b._id,
          title: b.title,
          excerpt: b.excerpt,
          image: b.image,
          active: b.active !== false,
          cardTitleColor: b.cardTitleColor || data.cardTitleColor,
          cardTextColor: b.cardTextColor || data.cardTextColor,
        }));
    } else if (Array.isArray(data.blogs) && data.blogs.length > 0) {
      cards = data.blogs;
    }

    if (cards.length > 0) {
      return {
        ...data,
        blogs: cards,
      };
    }
  }
  return defaultBlogData as unknown as HomeBlogData;
}

export async function getHomeFaqData(): Promise<HomeFaqData | null> {
  const data = await sanityFetch<HomeFaqData>({
    query: HOME_FAQ_QUERY,
    tags: ["emirateHomeFaq"],
  });
  return data;
}

export async function getHomeTestimonialsData(): Promise<TestimonialsData> {
  const data = await sanityFetch<TestimonialsData>({
    query: HOME_TESTIMONIALS_QUERY,
    tags: ["emirateHomeTestimonials"],
  });
  if (data && data.active !== false && data.testimonials && data.testimonials.length > 0) {
    return data;
  }
  return defaultTestimonialsData as unknown as TestimonialsData;
}

// ==========================================
// ABOUT PAGE FETCHERS
// ==========================================

export async function getAboutHeroData(): Promise<AboutHeroData> {
  const data = await sanityFetch<AboutHeroData>({
    query: ABOUT_HERO_QUERY,
    tags: ["emirateAboutHero"],
  });
  if (data && data.active !== false) {
    return data;
  }
  return defaultAboutHeroData as unknown as AboutHeroData;
}

export async function getAboutVisionData(): Promise<VisionData> {
  const data = await sanityFetch<VisionData>({
    query: ABOUT_VISION_QUERY,
    tags: ["emirateAboutVision"],
  });
  if (data && data.active !== false) {
    return data;
  }
  return defaultVisionData as unknown as VisionData;
}

export async function getAboutLocationData(): Promise<LocationData> {
  const data = await sanityFetch<LocationData>({
    query: ABOUT_LOCATION_QUERY,
    tags: ["emirateAboutLocation"],
  });
  if (data && data.active !== false) {
    return data;
  }
  return defaultLocationData as unknown as LocationData;
}

// ==========================================
// SERVICES PAGE FETCHERS
// ==========================================

export async function getServicesHeroData(): Promise<ServicesHeroData | null> {
  const data = await sanityFetch<ServicesHeroData>({
    query: SERVICES_HERO_QUERY,
    tags: ["emirateServicesHero"],
  });
  return data;
}

export async function getCorporateServicesData(): Promise<ServiceDetailData[]> {
  const data = await sanityFetch<ServiceDetailData[]>({
    query: CORPORATE_SERVICES_QUERY,
    tags: ["emirateCorporateService"],
  });
  if (data && data.length > 0) {
    return data;
  }
  return defaultServicesListData.services as unknown as ServiceDetailData[];
}

export async function getCorporateServiceBySlug(
  slug: string
): Promise<ServiceDetailData | null> {
  const data = await sanityFetch<ServiceDetailData>({
    query: CORPORATE_SERVICE_BY_SLUG_QUERY,
    params: { slug },
    tags: ["emirateCorporateService"],
  });
  return data;
}

export async function getAdditionalServicesData(): Promise<AdditionalServicesData> {
  const data = await sanityFetch<AdditionalServicesData>({
    query: ADDITIONAL_SERVICES_QUERY,
    tags: ["emirateAdditionalServicesSection"],
  });
  if (data) return data;
  return defaultAdditionalServicesData;
}

export async function getServicesFaqData(): Promise<FaqData> {
  const data = await sanityFetch<FaqData>({
    query: SERVICES_FAQ_QUERY,
    tags: ["emirateServicesFaq"],
  });
  if (data) return data;
  return defaultServiceFaqData;
}

export interface ServicesCtaData {
  active?: boolean;
  tag?: string;
  badge?: string;
  title?: string;
  description?: string;
  buttonText?: string;
  buttonHref?: string;
  backgroundImage?: string;
  backgroundColor?: string;
  titleColor?: string;
  descriptionColor?: string;
  tagColor?: string;
}

export async function getServicesCtaData(): Promise<ServicesCtaData | null> {
  const data = await sanityFetch<ServicesCtaData>({
    query: SERVICES_CTA_QUERY,
    tags: ["emirateServicesCta"],
  });
  return data;
}

// ==========================================
// BLOG PAGE FETCHERS
// ==========================================

export async function getBlogHeroData(): Promise<BlogHeroData> {
  const data = await sanityFetch<BlogHeroData>({
    query: BLOG_HERO_QUERY,
    tags: ["emirateBlogHero"],
  });
  if (data && data.active !== false) {
    return data;
  }
  return defaultBlogHeroData as unknown as BlogHeroData;
}

const localBlogPosts = defaultBlogsData.blogs as unknown as BlogPost[];

function backfillArticleSections(post: BlogPost): BlogPost {
  if (post.sections && post.sections.length > 0) return post;

  const local = localBlogPosts.find(
    (item) =>
      item.id === post.id ||
      item.title.trim().toLowerCase() === post.title?.trim().toLowerCase()
  );

  if (!local?.sections?.length) return post;
  return { ...post, sections: local.sections };
}

export async function getBlogPageData(): Promise<BlogsPageData> {
  const [settings, posts] = await Promise.all([
    sanityFetch<{
      active?: boolean;
      categories?: { id: string; label: string }[];
      backgroundColor?: string;
      highlightedBlog?: BlogPost | null;
      orderedBlogs?: BlogPost[] | null;
    }>({
      query: BLOG_SETTINGS_QUERY,
      tags: ["emirateBlogSettings"],
    }),
    sanityFetch<BlogPost[]>({
      query: BLOG_POSTS_QUERY,
      tags: ["emirateBlogPost"],
    }),
  ]);

  if ((posts && posts.length > 0) || settings?.highlightedBlog || (settings?.orderedBlogs && settings.orderedBlogs.length > 0)) {
    const rawPosts = posts || [];
    const finalBlogs: BlogPost[] = [];
    const seenIds = new Set<string>();

    // 1. Highlighted Blog: Selected in Sanity as the primary hero article
    if (settings?.highlightedBlog && settings.highlightedBlog.active !== false) {
      const hl: BlogPost = {
        ...settings.highlightedBlog,
        featured: true,
        active: true,
      };
      finalBlogs.push(hl);
      if (hl.id) seenIds.add(String(hl.id));
      if (hl.slug) seenIds.add(hl.slug);
    }

    // 2. Dragged & Ordered Blogs: Sequence determined directly by Sanity drag & drop
    if (Array.isArray(settings?.orderedBlogs)) {
      for (const rawB of settings.orderedBlogs) {
        const b = rawB;
        if (!b || b.active === false) continue;
        const idKey = b.id || b.slug;
        if (idKey && seenIds.has(String(idKey))) continue;

        finalBlogs.push({
          ...b,
          featured: false,
          active: true,
        });
        if (b.id) seenIds.add(String(b.id));
        if (b.slug) seenIds.add(b.slug);
      }
    }

    // 3. Fallback: Append any remaining published articles not explicitly ordered in Sanity
    for (const rawP of rawPosts) {
      const p = rawP;
      if (!p || p.active === false) continue;
      const idKey = p.id || p.slug;
      if (idKey && seenIds.has(String(idKey))) continue;

      finalBlogs.push({
        ...p,
        active: true,
        featured: settings?.highlightedBlog ? false : (p.featured ?? false),
      });
      if (p.id) seenIds.add(String(p.id));
      if (p.slug) seenIds.add(p.slug);
    }

    // 4. Guarantee that at least the first blog has featured: true if no other has it
    if (finalBlogs.length > 0 && !finalBlogs.some((b) => b.featured)) {
      finalBlogs[0].featured = true;
    }

    return {
      active: settings?.active ?? true,
      backgroundColor: settings?.backgroundColor,
      categories: settings?.categories || defaultBlogsData.categories,
      blogs: finalBlogs.map(backfillArticleSections),
    };
  }

  return defaultBlogsData as unknown as BlogsPageData;
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const post = await sanityFetch<BlogPost>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug },
    tags: ["emirateBlogPost"],
  });
  if (post && post.active !== false) return backfillArticleSections(post);

  const local = localBlogPosts.find((b) => b.id === slug && b.active !== false);
  return local || null;
}

// ==========================================
// COMMON FETCHERS
// ==========================================

export async function getNavbarData(): Promise<NavbarData | null> {
  return sanityFetch<NavbarData>({
    query: NAVBAR_QUERY,
    tags: ["emirateNavbar"],
  });
}

export async function getFooterData(): Promise<FooterData | null> {
  return sanityFetch<FooterData>({
    query: FOOTER_QUERY,
    tags: ["emirateFooter"],
  });
}

export async function getContactConfigData() {
  const data = await sanityFetch({
    query: CONTACT_CONFIG_QUERY,
    tags: ["emirateContactConfig"],
  });
  return data;
}

// ==========================================
// SEO & ANALYTICS FETCHERS
// ==========================================

export async function getGlobalSeoData(): Promise<GlobalSeoData> {
  const data = await sanityFetch<GlobalSeoData>({
    query: GLOBAL_SEO_QUERY,
    tags: ["emirateGlobalSeo"],
  });
  if (data && (data.siteName || data.gtmContainerId || data.gaMeasurementId)) {
    return {
      ...DEFAULT_GLOBAL_SEO,
      ...data,
    };
  }
  return DEFAULT_GLOBAL_SEO;
}

export async function getHomeSeoData(): Promise<PageSeoData> {
  const data = await sanityFetch<PageSeoData>({
    query: HOME_SEO_QUERY,
    tags: ["emirateHomeSeo"],
  });
  if (data && (data.seoTitle || data.metaDescription)) {
    return {
      ...DEFAULT_HOME_SEO,
      ...data,
    };
  }
  return DEFAULT_HOME_SEO;
}

export async function getAboutSeoData(): Promise<PageSeoData> {
  const data = await sanityFetch<PageSeoData>({
    query: ABOUT_SEO_QUERY,
    tags: ["emirateAboutSeo"],
  });
  if (data && (data.seoTitle || data.metaDescription)) {
    return {
      ...DEFAULT_ABOUT_SEO,
      ...data,
    };
  }
  return DEFAULT_ABOUT_SEO;
}

export async function getServicesSeoData(): Promise<PageSeoData> {
  const data = await sanityFetch<PageSeoData>({
    query: SERVICES_SEO_QUERY,
    tags: ["emirateServicesSeo"],
  });
  if (data && (data.seoTitle || data.metaDescription)) {
    return {
      ...DEFAULT_SERVICES_SEO,
      ...data,
    };
  }
  return DEFAULT_SERVICES_SEO;
}

export async function getBlogSeoData(): Promise<PageSeoData> {
  const data = await sanityFetch<PageSeoData>({
    query: BLOG_SEO_QUERY,
    tags: ["emirateBlogSeo"],
  });
  if (data && (data.seoTitle || data.metaDescription)) {
    return {
      ...DEFAULT_BLOG_SEO,
      ...data,
    };
  }
  return DEFAULT_BLOG_SEO;
}

export async function getContactSeoData(): Promise<PageSeoData> {
  const data = await sanityFetch<PageSeoData>({
    query: CONTACT_SEO_QUERY,
    tags: ["emirateContactSeo"],
  });
  if (data && (data.seoTitle || data.metaDescription)) {
    return {
      ...DEFAULT_CONTACT_SEO,
      ...data,
    };
  }
  return DEFAULT_CONTACT_SEO;
}

export async function getSitemapServices(): Promise<Array<{ slug: string; _updatedAt?: string }>> {
  const data = await sanityFetch<Array<{ slug: string; _updatedAt?: string }>>({
    query: SITEMAP_SERVICES_QUERY,
    tags: ["emirateCorporateService"],
  });
  return data || [];
}

export async function getSitemapBlogs(): Promise<Array<{ slug: string; _updatedAt?: string; date?: string }>> {
  const data = await sanityFetch<Array<{ slug: string; _updatedAt?: string; date?: string }>>({
    query: SITEMAP_BLOGS_QUERY,
    tags: ["emirateBlogPost"],
  });
  return data || [];
}

