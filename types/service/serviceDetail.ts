import type { ServiceItem } from "./servicesList";

export interface ServiceDetailData extends ServiceItem {
  /** REQ-078: the service's own overview rows; a highlighted value shows as a badge. */
  overview: { label: string; value: string; highlight: boolean }[];
  steps: {
    step: string;
    title: string;
    description: string;
  }[];
}
