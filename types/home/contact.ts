import type { Picture } from "@/src/web/site";

export interface HomeContactData {
  active?: boolean;
  badge?: string;
  titlePrefix?: string;
  highlightedTitle?: string;
  description?: string;
  formTitle?: string;
  formDescription?: string;
  advisorImage?: Picture | null;
  advisorStatusText?: string;
  advisorCalloutText?: string;
  confidentialityText?: string;
  responseTimeText?: string;
}
