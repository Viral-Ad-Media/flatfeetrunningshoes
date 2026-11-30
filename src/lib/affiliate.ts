/**
 * Affiliate product blocks shown inside articles.
 *
 * Editors drop a product into an article's Markdown with a line on its own:
 *
 *     [product id="brooks-adrenaline-gts"]
 *
 * or paste the product inline as a fenced block:
 *
 *     ```product
 *     { "name": "...", "image": "/uploads/...", "url": "https://..." }
 *     ```
 *
 * The admin panel owns where products are stored (src/lib/products.ts);
 * `getProductsByIds` here is a stub until that lands.
 */

import type { AffiliateProduct } from "./affiliate-types";

type ProductLayout = NonNullable<AffiliateProduct["layout"]>;
type ProductAccent = NonNullable<AffiliateProduct["accent"]>;

export type { AffiliateProduct };

const LAYOUTS: ProductLayout[] = ["card", "wide", "compact"];
const ACCENTS: ProductAccent[] = ["coral", "navy", "green"];

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const strList = (v: unknown) =>
  Array.isArray(v) ? v.map(str).filter((s): s is string => Boolean(s)) : undefined;

/** Validates untrusted product data (from Markdown or the database). Returns null when unusable. */
export function normalizeProduct(raw: unknown, fallbackId = "product"): AffiliateProduct | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = str(r.name);
  const image = str(r.image);
  const url = safeUrl(str(r.url));
  if (!name || !url) return null;
  const rating = typeof r.rating === "number" && r.rating >= 0 && r.rating <= 5 ? r.rating : undefined;
  return {
    id: str(r.id) ?? fallbackId,
    name,
    image: image && safeUrl(image, true) ? image : "",
    imageAlt: str(r.imageAlt),
    url,
    badge: str(r.badge),
    rating,
    price: str(r.price),
    blurb: str(r.blurb),
    pros: strList(r.pros),
    cons: strList(r.cons),
    buttonLabel: str(r.buttonLabel),
    layout: LAYOUTS.includes(r.layout as ProductLayout) ? (r.layout as ProductLayout) : undefined,
    accent: ACCENTS.includes(r.accent as ProductAccent) ? (r.accent as ProductAccent) : undefined,
  };
}

/** Allows http(s) links, plus site-relative paths when `allowRelative` is set. */
function safeUrl(u: string | undefined, allowRelative = false) {
  if (!u) return undefined;
  if (allowRelative && u.startsWith("/") && !u.startsWith("//")) return u;
  try {
    const parsed = new URL(u);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? u : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Looks up saved products by id. No product store exists yet, so this returns
 * nothing and `[product id]` shortcodes render as empty until the admin panel
 * adds one.
 */
export async function getProductsByIds(ids: string[]): Promise<AffiliateProduct[]> {
  void ids;
  return [];
}
