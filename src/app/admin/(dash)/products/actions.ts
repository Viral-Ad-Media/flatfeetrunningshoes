"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireDb } from "@/db";
import { products } from "@/db/schema";
import { requireCap } from "@/lib/admin";

const Input = z.object({
  name: z.string().trim().min(1, "Add a product name."),
  url: z.string().trim().url("Add the product link (https://…)."),
  image: z.string().trim().default(""),
  imageAlt: z.string().trim().default(""),
  price: z.string().trim().default(""),
  rating: z.string().trim().regex(/^$|^[0-5](\.\d)?$/, "Rating must be between 0 and 5.").default(""),
  badge: z.string().trim().default(""),
  description: z.string().trim().default(""),
  pros: z.string().default(""),
  cons: z.string().default(""),
  buttonText: z.string().trim().default("Check price"),
  layout: z.enum(["card", "wide", "compact"]).default("card"),
  accent: z.enum(["coral", "navy", "green"]).default("coral"),
});
export type ProductInput = z.input<typeof Input>;

export async function saveProduct(id: string | null, input: ProductInput) {
  await requireCap("manage_products");
  const r = Input.safeParse(input);
  if (!r.success) return { error: r.error.issues.map((i) => i.message).join(" ") };
  const { layout, accent, ...rest } = r.data;
  const values = { ...rest, design: JSON.stringify({ layout, accent }), updatedAt: new Date() };
  const db = requireDb();
  let newId = id;
  if (id) await db.update(products).set(values).where(eq(products.id, id));
  else [{ id: newId }] = await db.insert(products).values(values).returning({ id: products.id });
  revalidatePath("/", "layout");
  return { ok: true, id: newId! };
}

export async function deleteProducts(ids: string[]) {
  await requireCap("manage_products");
  if (ids.length) await requireDb().delete(products).where(inArray(products.id, ids));
  revalidatePath("/", "layout");
  return { ok: true };
}
