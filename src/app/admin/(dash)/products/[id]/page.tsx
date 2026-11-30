import type { Metadata } from "next";
import { ProductEditor } from "@/components/admin/product-editor";
import { requireCap } from "@/lib/admin";
import { getLibrary } from "@/lib/media";
import { loadProduct } from "../load";

export const metadata: Metadata = { title: "Affiliate Product" };

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCap("manage_products");
  const { id } = await params;
  return <ProductEditor key={String(id)} id={id} initial={await loadProduct(id)} media={await getLibrary()} />;
}
