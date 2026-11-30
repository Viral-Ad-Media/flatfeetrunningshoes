import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireDb } from "@/db";
import { pages, posts } from "@/db/schema";
import { requireCap } from "@/lib/admin";
import { previewHtml } from "../../../content-actions";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

/** Draft preview for signed-in editors. Rendered in a sandboxed frame so content scripts can't run. */
export default async function Preview({ params }: { params: Promise<{ type: string; id: string }> }) {
  const { type, id } = await params;
  if ((type !== "post" && type !== "page") || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireCap(type === "post" ? "edit_posts" : "edit_pages");
  const t = type === "post" ? posts : pages;
  const [item] = await requireDb().select({ title: t.title, description: t.description, body: t.body }).from(t).where(eq(t.id, id));
  if (!item) notFound();
  const html = await previewHtml(item.body);
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return (
    <div className="wrap">
      <div className="notice notice-info">
        <p>This is a preview. It isn&apos;t public until you publish.</p>
      </div>
      <iframe
        title="Preview"
        sandbox=""
        style={{ width: "100%", height: "80vh", border: "1px solid #c3c4c7", background: "#fff" }}
        srcDoc={`<!doctype html><meta charset="utf-8"><style>body{font:17px/1.7 Georgia,serif;color:#0f1f33;max-width:760px;margin:30px auto;padding:0 20px}img{max-width:100%;height:auto;border-radius:12px}h1,h2,h3{font-family:sans-serif;color:#123a63}a{color:#e5482d}table{border-collapse:collapse}td,th{border:1px solid #ddd;padding:4px 8px}</style><h1>${esc(item.title)}</h1><p style="color:#5b6878">${esc(item.description)}</p>${html}`}
      />
    </div>
  );
}
