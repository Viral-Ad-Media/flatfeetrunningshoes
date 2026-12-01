import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TermEditForm } from "@/components/admin/term-screen";
import { requireCap } from "@/lib/admin";
import { saveTag } from "../../categories/actions";
import { loadTags } from "../data";

export const metadata: Metadata = { title: "Edit Tag" };

export default async function EditTag({ params }: { params: Promise<{ slug: string }> }) {
  await requireCap("manage_categories");
  const { slug } = await params;
  const t = (await loadTags()).find((x) => x.slug === decodeURIComponent(slug));
  if (!t) notFound();
  return (
    <div className="wrap">
      <h1>Edit Tag</h1>
      <TermEditForm kind="tag" initial={{ name: t.name, slug: t.slug, description: t.description }} save={saveTag.bind(null, t.slug)} />
    </div>
  );
}
