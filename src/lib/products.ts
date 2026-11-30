import "server-only";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { products, type ProductRow } from "@/db/schema";
import type { AffiliateProduct } from "./affiliate-types";

export type ProductDesign = {
  layout?: AffiliateProduct["layout"];
  accent?: AffiliateProduct["accent"];
};

const lines = (s: string) =>
  s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

export function toAffiliateProduct(r: ProductRow): AffiliateProduct {
  let design: ProductDesign = {};
  try {
    design = JSON.parse(r.design) as ProductDesign;
  } catch {}
  const rating = Number(r.rating);
  return {
    id: r.id,
    name: r.name,
    image: r.image,
    imageAlt: r.imageAlt || r.name,
    url: r.url,
    badge: r.badge || undefined,
    rating: Number.isFinite(rating) && r.rating !== "" ? Math.max(0, Math.min(5, rating)) : undefined,
    price: r.price || undefined,
    blurb: r.description || undefined,
    pros: lines(r.pros),
    cons: lines(r.cons),
    buttonLabel: r.buttonText || "Check price",
    layout: design.layout ?? "card",
    accent: design.accent ?? "coral",
  };
}

/** Products referenced by [product id="..."] blocks. Unknown ids are skipped. */
export async function getProductsByIds(ids: string[]): Promise<AffiliateProduct[]> {
  const valid = [...new Set(ids)].filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (!db || !valid.length) return [];
  try {
    const rows = await db.select().from(products).where(inArray(products.id, valid));
    return rows.map(toAffiliateProduct);
  } catch {
    return []; // products table not created yet
  }
}
