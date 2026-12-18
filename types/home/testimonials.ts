import type { Picture } from "@/src/web/site";

export interface TestimonialItem {
  id?: number | string;
  name: string;
  role?: string;
  company?: string;
  image?: Picture | null;
  quote: string;
  rating?: number;
  leftPercent?: number;
  topPercent?: number;
  active?: boolean;
}

export interface TestimonialsData {
  active?: boolean;
  title?: string;
  description?: string;
  buttonText?: string;
  buttonHref: string;
  /** REQ-066: read out for the arrow buttons. */
  previousLabel?: string;
  nextLabel?: string;
  testimonials?: TestimonialItem[];
}
