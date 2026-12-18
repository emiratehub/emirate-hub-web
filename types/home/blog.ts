import type { Picture } from "@/src/web/site";

export interface HomeBlogCard {
  id: string;
  title: string;
  excerpt: string;
  image: Picture | null;
  active?: boolean;
  cardTitleColor?: string;
  cardTextColor?: string;
}

export interface HomeBlogData {
  active: boolean;
  backgroundColor?: string;
  titleColor?: string;
  subtitleColor?: string;
  cardTitleColor?: string;
  cardTextColor?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  buttonArrowColor?: string;
  buttonHoverTextColor?: string;
  title: string;
  titleHref?: string;
  subtitle: string;
  viewAllText: string;
  viewAllHref: string;
  /** #198: the link on each card, from the Blog page words. */
  readMore: string;
  blogs: HomeBlogCard[];
}

