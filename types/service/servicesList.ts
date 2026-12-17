import type { Picture } from "@/src/web/site";

export type ServiceType = "main service" | "normal service";

export interface ServiceItem {
  id: string;
  slug?: string;
  number: string;
  tag: string;
  title: string;
  serviceType: ServiceType;
  active: boolean;
  image: Picture | null;
  description: string;
  featuresHeading: string;
  keyFeatures: string[];
  features?: string[];
  buttonText: string;
  buttonHref: string;
}

export interface ServicesListData {
  active: boolean;
  services: ServiceItem[];
}
