export interface SocialLink {
  platform: string;
  url: string;
}

export interface GlobalSeoData {
  /** REQ-075: added once to every title after " | ". */
  titleEnding?: string;
  xAccount?: string;
  googleCode?: string;
  bingCode?: string;
  /** REQ-073: extra addresses robots.txt keeps out on the live site. */
  keepOut?: string[];
  siteName?: string;
  siteUrl?: string;
  locale?: string;
  defaultSeoTitle?: string;
  defaultMetaDescription?: string;
  defaultOgImage?: string;
  organizationName?: string;
  organizationDescription?: string;
  addressStreet?: string;
  addressLocality?: string;
  addressCountry?: string;
  supportPhone?: string;
  supportEmail?: string;
  workingHours?: string;
  googleMapsUrl?: string;
  socialLinks?: SocialLink[];
}

export interface PageSeoData {
  seoTitle?: string;
  metaDescription?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
  noFollow?: boolean;
}
