import type { Picture } from "@/src/web/site";

export interface HomeServiceItem {
  id: number | string;
  slug: string;
  number: string;
  tag: string;
  image: Picture | null;
  title: string;
  description: string;
  buttonText?: string;
  active?: boolean;
}

export interface HomeServiceData {
  active: boolean;
  badge: string;
  titlePrefix: string;
  highlightedTitle: string;
  titleSuffix: string;
  description: string;
  viewAllButtonText: string;
  viewAllButtonHref: string;
  /** REQ-066: read out for each dot; the service number follows it. */
  dotLabel: string;
  services: HomeServiceItem[];
}

