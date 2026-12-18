import type { Picture } from "@/src/web/site";

export interface LocationScheduleItem {
  days: string;
  hours: string;
  isClosed?: boolean;
}

export interface HeadOfficeCard {
  badge: string;
  unit: string;
  building: string;
  location: string;
}

export interface AccessibilityCard {
  badge: string;
  title: string;
  description: string;
}

export interface WorkingHoursCard {
  badge: string;
  schedule: LocationScheduleItem[];
}

export interface LocationCards {
  headOffice: HeadOfficeCard;
  accessibility: AccessibilityCard;
  workingHours: WorkingHoursCard;
}

export interface LocationData {
  active: boolean;
  backgroundColor?: string;
  badge?: string;
  titleColor?: string;
  highlightColor?: string;
  descriptionColor?: string;
  cardBackgroundColor?: string;
  cardTitleColor?: string;
  cardTextColor?: string;
  header: {
    titlePrefix: string;
    highlight: string;
    description: string;
  };
  googleMapsUrl: string;
  mapEmbedUrl: string;
  defaultZoom: number;
  minZoom: number;
  maxZoom: number;
  buttonText: string;
  /** REQ-066 (ADR-0026 W15): the note and button shown before the map loads. */
  mapNote: string;
  showMap: string;
  /** #193 (ADR-0029 Q77): a still map picture, shown until the live map loads. */
  mapPicture: Picture | null;
  cards: LocationCards;
}
