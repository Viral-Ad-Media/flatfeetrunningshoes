import "server-only";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireDb } from "@/db";
import { products } from "@/db/schema";
import { toAffiliateProduct } from "@/lib/products";

export async function loadProduct(id: string | null) {
  const blank = { name: "", url: "", image: "", imageAlt: "", price: "", rating: "", badge: "", description: "", pros: "", cons: "", buttonText: "Check price", layout: "card" as const, accent: "coral" as const };
  if (!id) return blank;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [r] = await requireDb().select().from(products).where(eq(products.id, id));
  if (!r) notFound();
  const a = toAffiliateProduct(r);
  return { name: r.name, url: r.url, image: r.image, imageAlt: r.imageAlt, price: r.price, rating: r.rating, badge: r.badge, description: r.description, pros: r.pros, cons: r.cons, buttonText: r.buttonText, layout: a.layout ?? "card", accent: a.accent ?? "coral" };
}
