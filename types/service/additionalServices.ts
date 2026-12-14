export interface AdditionalServiceItem {
  id: string;
  _key?: string;
  number: string;
  badge: string;
  title: string;
  description: string;
  featuresHeading: string;
  features: string[];
  buttonText: string;
  buttonHref: string;
}

export interface AdditionalServicesSectionHeader {
  badge: string;
  titlePrefix: string;
  highlightedTitle: string;
  description: string;
}

// The section header fields can also sit directly on the data, in older content.
export interface AdditionalServicesData extends Partial<AdditionalServicesSectionHeader> {
  active: boolean;
  backgroundColor?: string;
  titleColor?: string;
  highlightColor?: string;
  descriptionColor?: string;
  sectionHeader: AdditionalServicesSectionHeader;
  services: AdditionalServiceItem[];
}
