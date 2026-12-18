import type { Picture } from "@/src/web/site";

export interface HeroHeading {
  prefix: string;
  highlightedText: string;
  highlightedBoldKeyword?: string;
}

export interface HeroData {
  active: boolean;
  backgroundImages: Picture[];
  heading: HeroHeading;
  subheading: string;
  description: string;
  buttonText: string;
  buttonHref: string;
  serviceSlug?: string;
  /** REQ-066: the hint on phones to swipe the picture. */
  swipeHint: string;
}
