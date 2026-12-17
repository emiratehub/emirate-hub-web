import type { Picture } from "@/src/web/site";

export interface HomeContactData {
  active?: boolean;
  backgroundColor?: string;
  badge?: string;
  titlePrefix?: string;
  highlightedTitle?: string;
  titleColor?: string;
  highlightColor?: string;
  description?: string;
  descriptionColor?: string;
  formTitle?: string;
  formTitleColor?: string;
  formDescription?: string;
  formTextColor?: string;
  formBackgroundColor?: string;
  submitButtonBackgroundColor?: string;
  submitButtonTextColor?: string;
  advisorImage?: Picture | null;
  advisorStatusText?: string;
  advisorCalloutText?: string;
  confidentialityText?: string;
  responseTimeText?: string;
}
