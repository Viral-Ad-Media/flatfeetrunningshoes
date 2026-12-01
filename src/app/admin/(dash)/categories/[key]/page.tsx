import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TermEditForm } from "@/components/admin/term-screen";
import { requireCap } from "@/lib/admin";
import { getCategories } from "@/lib/content";
import { saveCategory } from "../actions";

export const metadata: Metadata = { title: "Edit Category" };

export default async function EditCategory({ params }: { params: Promise<{ key: string }> }) {
  await requireCap("manage_categories");
  const { key } = await params;
  const cats = await getCategories();
  const c = cats.find((x) => x.key === decodeURIComponent(key));
  if (!c) notFound();
  const others = [...cats].filter((x) => x.key !== c.key && !x.path.startsWith(c.path + "/")).sort((a, b) => a.path.localeCompare(b.path));
  return (
    <div className="wrap">
      <h1>Edit Category</h1>
      <TermEditForm
        kind="category"
        initial={{ name: c.title, slug: c.path.split("/").pop()!, description: c.intro, parent: c.parent }}
        parents={others.map((x) => ({ path: x.path, title: x.title, depth: x.path.split("/").length - 1 }))}
        save={saveCategory.bind(null, c.key)}
      />
    </div>
  );
}
