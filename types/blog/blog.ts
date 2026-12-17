import type { Picture } from "@/src/web/site";

export interface BlogAuthor {
  name: string;
  role?: string;
  avatar?: Picture | null;
  bio?: string;
  linkedIn?: string;
}

export interface BlogSection {
  heading?: string;
  paragraphs: string[];
}

export interface BlogItem {
  id: string;
  slug?: string;
  title: string;
  excerpt: string;
  category?: string;
  date?: string;
  readTime?: string;
  author?: BlogAuthor | null;
  image?: Picture | null;
  featured?: boolean;
  active: boolean;
  tags?: string[];
  sections?: BlogSection[];
  keyTakeaways?: string[];
  summaryQuote?: string;
  backgroundColor?: string;
  titleColor?: string;
  textColor?: string;
  quoteColor?: string;
}

export type BlogPost = BlogItem;

export interface BlogCategory {
  id: string;
  label: string;
}

export interface BlogsPageData {
  active: boolean;
  backgroundColor?: string;
  categories?: BlogCategory[];
  blogs: BlogItem[];
}
