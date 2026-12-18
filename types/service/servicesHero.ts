import type { Picture } from "@/src/web/site";

export interface ServicesHeroData {
  active?: boolean;
  title?: string;
  highlightedTitle?: string;
  subheading?: string;
  description?: string;
  buttonText?: string;
  buttonHref: string;
  backgroundImage?: Picture | null;
  breadcrumb?: {
    parentLabel?: string;
    parentHref?: string;
    label?: string;
  };
}
