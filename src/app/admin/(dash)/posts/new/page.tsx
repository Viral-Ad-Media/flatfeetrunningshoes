import type { Metadata } from "next";
import { Editor } from "@/components/admin/editor";
import { requireCap } from "@/lib/admin";
import { loadEditor } from "../../editor-data";

export const metadata: Metadata = { title: "Add New Post" };

export default async function NewPost() {
  const user = await requireCap("edit_posts");
  return <Editor {...await loadEditor("post", null, user)} />;
}
