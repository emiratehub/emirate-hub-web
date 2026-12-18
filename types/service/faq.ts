export interface FaqItem {
  id?: number | string;
  _key?: string;
  number: string;
  category: string;
  question: string;
  answer: string;
}

export interface FaqSectionHeader {
  badge: string;
  titlePrefix: string;
  highlightedTitle: string;
  description: string;
  searchPlaceholder: string;
  /** #198: shown when the search finds nothing; the search words follow it. */
  noMatch?: string;
  clearSearch?: string;
}

export interface FaqHelpBox {
  active: boolean;
  title: string;
  description: string;
  buttonText: string;
  buttonHref: string;
  whatsappText: string;
  whatsappHref: string;
}

export interface FaqData {
  active: boolean;
  backgroundColor?: string;
  titleColor?: string;
  highlightColor?: string;
  descriptionColor?: string;
  questionColor?: string;
  answerColor?: string;
  sectionHeader: FaqSectionHeader;
  /** #192: the home page has none. */
  helpBox: FaqHelpBox | null;
  items: FaqItem[];
}
