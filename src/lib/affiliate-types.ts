/** Shared shape for affiliate product blocks. Keep this file identical in every branch. */
export type AffiliateProduct = {
  id: string;
  name: string;
  image: string;
  imageAlt?: string;
  url: string;
  badge?: string;
  /** 0 to 5 */
  rating?: number;
  price?: string;
  blurb?: string;
  pros?: string[];
  cons?: string[];
  buttonLabel?: string;
  layout?: "card" | "wide" | "compact";
  accent?: "coral" | "navy" | "green";
};
