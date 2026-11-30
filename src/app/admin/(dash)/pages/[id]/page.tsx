import type { Metadata } from "next";
import { Editor } from "@/components/admin/editor";
import { requireCap } from "@/lib/admin";
import { loadEditor } from "../../editor-data";

export const metadata: Metadata = { title: "Edit Page" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireCap("edit_pages");
  const { id } = await params;
  return <Editor key={id} {...await loadEditor("page", id, user)} />;
}
