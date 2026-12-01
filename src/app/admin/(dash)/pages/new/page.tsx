import type { Metadata } from "next";
import { Editor } from "@/components/admin/editor";
import { requireCap } from "@/lib/admin";
import { loadEditor } from "../../editor-data";

export const metadata: Metadata = { title: "Add New Page" };

export default async function NewPage() {
  const user = await requireCap("edit_pages");
  return <Editor {...await loadEditor("page", null, user)} />;
}
