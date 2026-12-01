import type { Metadata } from "next";
import { TermScreen, type TermRow } from "@/components/admin/term-screen";
import { requireCap } from "@/lib/admin";
import { loadTags } from "./data";
import { deleteTags, saveTag } from "../categories/actions";

export const metadata: Metadata = { title: "Tags" };

export default async function Tags() {
  await requireCap("manage_categories");
  const tags = await loadTags();
  const list: TermRow[] = tags.map((t) => ({
    id: t.slug,
    name: t.name,
    slug: t.slug,
    description: t.description,
    count: t.count,
    depth: 0,
    viewUrl: `/tag/${t.slug}/`,
    filterUrl: `/admin/posts/?tag=${encodeURIComponent(t.name)}`,
  }));
  return (
    <div className="wrap nosubsub">
      <h1 className="wp-heading-inline">Tags</h1>
      <hr className="wp-header-end" />
      <TermScreen kind="tag" rows={list} save={saveTag.bind(null, null)} remove={deleteTags} />
    </div>
  );
}
