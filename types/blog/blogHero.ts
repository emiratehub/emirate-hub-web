
export interface BlogHeroBreadcrumb {
  parentLabel: string;
  parentHref: string;
  label: string;
}

export interface BlogHeroQuickTag {
  label: string;
  category: string;
}

export interface BlogHeroStat {
  value: string;
  label: string;
}

export interface BlogHeroData {
  active: boolean;
  breadcrumb?: BlogHeroBreadcrumb;
  badge?: string;
  title: string;
  highlightedTitle?: string;
  subtitle?: string;
  description?: string;
  stats?: BlogHeroStat[];
}
