import type { Metadata } from "next";
import { requireDb } from "@/db";
import { products } from "@/db/schema";
import { WidgetsEditor } from "@/components/admin/widgets-editor";
import { requireCap } from "@/lib/admin";
import { getWidgets, WIDGET_AREAS } from "@/lib/settings";

export const metadata: Metadata = { title: "Widgets" };

export default async function Widgets() {
  await requireCap("manage_options");
  const [a, f, p] = await Promise.all([getWidgets("article-sidebar"), getWidgets("footer"), requireDb().select({ id: products.id, name: products.name }).from(products)]);
  return (
    <div className="wrap">
      <h1>Widgets</h1>
      <WidgetsEditor initial={{ "article-sidebar": a, footer: f }} areas={WIDGET_AREAS} products={p} />
    </div>
  );
}
