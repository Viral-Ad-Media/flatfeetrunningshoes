import type { Metadata } from "next";
import { ProductEditor } from "@/components/admin/product-editor";
import { requireCap } from "@/lib/admin";
import { getLibrary } from "@/lib/media";
import { loadProduct } from "../load";

export const metadata: Metadata = { title: "Affiliate Product" };

export default async function ProductPage() {
  await requireCap("manage_products");

  return <ProductEditor key={String(null)} id={null} initial={await loadProduct(null)} media={await getLibrary()} />;
}
