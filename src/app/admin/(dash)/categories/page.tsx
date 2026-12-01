import type { Metadata } from "next";
import { requireDb } from "@/db";
import { posts } from "@/db/schema";
import { TermScreen, type TermRow } from "@/components/admin/term-screen";
import { requireCap } from "@/lib/admin";
import { getCategories } from "@/lib/content";
import { deleteCategories, saveCategory } from "./actions";

export const metadata: Metadata = { title: "Categories" };

export default async function Categories() {
  await requireCap("manage_categories");
  const cats = await getCategories();
  const rows = await requireDb().select({ categories: posts.categories }).from(posts);
  const count = (k: string) => rows.filter((r) => r.categories.split(",").includes(k)).length;
  const depth = (path: string) => path.split("/").length - 1;
  // Parent first, then children, like WordPress' hierarchical list.
  const ordered = [...cats].sort((a, b) => a.path.localeCompare(b.path));
  const list: TermRow[] = ordered.map((c) => ({
    id: c.key,
    name: c.title,
    slug: c.path.split("/").pop()!,
    description: c.intro,
    count: count(c.key),
    depth: depth(c.path),
    viewUrl: `/${c.path}/`,
    filterUrl: `/admin/posts/?cat=${c.key}`,
    protected: c.key === "blog" || c.key === "foot-health",
  }));
  return (
    <div className="wrap nosubsub">
      <h1 className="wp-heading-inline">Categories</h1>
      <hr className="wp-header-end" />
      <TermScreen
        kind="category"
        rows={list}
        parents={ordered.map((c) => ({ path: c.path, title: c.title, depth: depth(c.path) }))}
        save={saveCategory.bind(null, null)}
        remove={deleteCategories}
      />
    </div>
  );
}
