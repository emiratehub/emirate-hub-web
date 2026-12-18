import type { Picture } from "@/src/web/site";

export interface HomeBlogCard {
  id: string;
  title: string;
  excerpt: string;
  image: Picture | null;
  active?: boolean;
}

export interface HomeBlogData {
  active: boolean;
  title: string;
  titleHref?: string;
  subtitle: string;
  viewAllText: string;
  viewAllHref: string;
  /** #198: the link on each card, from the Blog page words. */
  readMore: string;
  blogs: HomeBlogCard[];
}

