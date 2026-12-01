import type { Metadata } from "next";
import { Editor } from "@/components/admin/editor";
import { requireCap } from "@/lib/admin";
import { loadEditor } from "../../editor-data";

export const metadata: Metadata = { title: "Edit Post" };

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireCap("edit_posts");
  const { id } = await params;
  return <Editor key={id} {...await loadEditor("post", id, user)} />;
}
