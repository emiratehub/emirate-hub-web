import type { Picture } from "@/src/web/site";

export interface HeroHeading {
  prefix: string;
  boldKeyword?: string;
  middle?: string;
  highlightedText: string;
  highlightedBoldKeyword?: string;
  suffix?: string;
}

export interface HeroData {
  active: boolean;
  backgroundColor?: string;
  headingColor?: string;
  highlightColor?: string;
  subheadingColor?: string;
  descriptionColor?: string;
  buttonBackgroundColor?: string;
  buttonTextColor?: string;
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
