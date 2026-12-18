export interface FooterLink {
  name: string;
  href: string;
}

export interface FooterHeadOffice {
  title?: string;
  unit?: string;
  location?: string;
}

export type FooterSocialPlatform =
  | "linkedin"
  | "twitter"
  | "instagram"
  | "facebook"
  | "youtube";

export interface FooterSocialLink {
  platform: FooterSocialPlatform;
  url: string;
}

export interface FooterData {
  logo?: string;
  description?: string;
  headOffice?: FooterHeadOffice;
  phone?: string;
  email?: string;
  workingHours?: string;
  quickLinks?: FooterLink[];
  socialLinks?: FooterSocialLink[];
}
