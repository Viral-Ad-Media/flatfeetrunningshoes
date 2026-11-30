import "server-only";
import { desc, eq } from "drizzle-orm";
import { requireDb } from "@/db";
import { pages, posts, user as users } from "@/db/schema";
import type { AdminUser } from "@/lib/admin";
import { getCategories } from "@/lib/content";
import { can } from "@/lib/roles";
import { parseKeywords } from "@/lib/seo/analyzer";
import type { ItemType } from "./content-actions";
import type { ListRow } from "@/components/admin/content-list";

const fmt = (d: Date) => d.toLocaleString("en-US", { year: "numeric", month: "2-digit", day: "2-digit", hour: "numeric", minute: "2-digit", timeZone: "UTC" });

export type ListQuery = { post_status?: string; s?: string; cat?: string; tag?: string; author?: string };

export async function loadList(type: ItemType, q: ListQuery, me: AdminUser) {
  const db = requireDb();
  const t = type === "post" ? posts : pages;
  const rows = await db
    .select({ item: t, authorName: users.name })
    .from(t)
    .leftJoin(users, eq(users.id, t.authorId))
    .orderBy(desc(t.publishedAt));
  const mineOnly = !can(me.role, "edit_others_posts");
  const visible = rows.filter((r) => !mineOnly || r.item.authorId === me.id);

  const counts = { all: 0, mine: 0, published: 0, draft: 0, pending: 0, trash: 0 } as Record<string, number>;
  for (const r of visible) {
    counts[r.item.status]++;
    if (r.item.status !== "trash") counts.all++;
    if (r.item.authorId === me.id && r.item.status !== "trash") counts.mine++;
  }

  const cats = await getCategories();
  const catTitle = new Map(cats.map((c) => [c.key, c.title]));
  const status = q.post_status ?? "all";
  const s = (q.s ?? "").toLowerCase();
  const filtered = visible.filter(({ item }) => {
    if (status === "all" ? item.status === "trash" : status === "mine" ? item.authorId !== me.id || item.status === "trash" : item.status !== status) return false;
    if (s && !`${item.title} ${item.slug} ${item.focusKeyword}`.toLowerCase().includes(s)) return false;
    if (type === "post" && q.cat && !("categories" in item && item.categories.split(",").includes(q.cat))) return false;
    if (type === "post" && q.tag && !("tags" in item && item.tags.toLowerCase().split(",").map((x) => x.trim()).includes(q.tag.toLowerCase()))) return false;
    return true;
  });

  const list: ListRow[] = filtered.map(({ item, authorName }) => ({
    id: item.id,
    title: item.title,
    slug: item.slug,
    status: item.status,
    author: authorName ?? "—",
    categories: "categories" in item ? item.categories.split(",").filter(Boolean).map((k) => ({ key: k, title: catTitle.get(k) ?? k })) : [],
    tags: "tags" in item ? item.tags.split(",").map((x) => x.trim()).filter(Boolean) : [],
    score: parseKeywords(item.focusKeyword).length ? item.seoScore : null,
    keyword: parseKeywords(item.focusKeyword)[0] ?? "",
    date: fmt(item.status === "published" ? item.publishedAt : item.updatedAt),
    dateLabel: item.status === "published" ? "Published" : "Last Modified",
    pillar: item.pillar,
  }));

  return { list, counts, status, categories: cats.filter((c) => c.key !== "blog").map((c) => ({ key: c.key, title: c.title })) };
}
