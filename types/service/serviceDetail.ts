import type { ServiceItem } from "./servicesList";

export interface ServiceDetailData extends ServiceItem {
  timeline: string;
  jurisdiction: string;
  steps: {
    step: string;
    title: string;
    description: string;
  }[];
}
