import "server-only";
import { requireDb } from "@/db";
import { posts, tagsTable } from "@/db/schema";
import { tagSlug } from "@/lib/content";

export async function loadTags() {
  const db = requireDb();
  const [rows, meta] = await Promise.all([db.select({ tags: posts.tags }).from(posts), db.select().from(tagsTable)]);
  const map = new Map<string, { name: string; count: number; description: string }>();
  for (const m of meta) map.set(m.slug, { name: m.name, count: 0, description: m.description });
  for (const r of rows)
    for (const t of r.tags.split(",").map((x) => x.trim()).filter(Boolean)) {
      const s = tagSlug(t);
      const e = map.get(s) ?? { name: t, count: 0, description: "" };
      e.count++;
      map.set(s, e);
    }
  return [...map.entries()].map(([slug, v]) => ({ slug, ...v })).sort((a, b) => a.name.localeCompare(b.name));
}

