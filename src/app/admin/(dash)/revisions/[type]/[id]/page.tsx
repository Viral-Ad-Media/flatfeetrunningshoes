import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireDb } from "@/db";
import { pages, posts, revisions, user as users } from "@/db/schema";
import { RevisionsBrowser } from "@/components/admin/revisions-browser";
import { requireCap } from "@/lib/admin";

export const metadata: Metadata = { title: "Revisions" };

export default async function Revisions({ params }: { params: Promise<{ type: string; id: string }> }) {
  const { type, id } = await params;
  if ((type !== "post" && type !== "page") || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireCap(type === "post" ? "edit_posts" : "edit_pages");
  const db = requireDb();
  const t = type === "post" ? posts : pages;
  const [item] = await db.select({ title: t.title, body: t.body }).from(t).where(eq(t.id, id));
  if (!item) notFound();
  const revs = await db
    .select({ r: revisions, author: users.name })
    .from(revisions)
    .leftJoin(users, eq(users.id, revisions.authorId))
    .where(and(eq(revisions.itemType, type), eq(revisions.itemId, id)))
    .orderBy(desc(revisions.createdAt));
  return (
    <div className="wrap">
      <h1>Compare Revisions of “{item.title}”</h1>
      <RevisionsBrowser
        type={type}
        itemId={id}
        title={item.title}
        current={item}
        revs={revs.map(({ r, author }) => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, author: author ?? "Unknown", createdAt: r.createdAt.toISOString() }))}
      />
    </div>
  );
}
