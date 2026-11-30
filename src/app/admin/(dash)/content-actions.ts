"use server";

import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireDb } from "@/db";
import { pages, posts, revisions } from "@/db/schema";
import { requireCap, requireUser, type AdminUser } from "@/lib/admin";
import { expandBlocks, productIds } from "@/lib/blocks";
import { getCategories } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import { getProductsByIds } from "@/lib/products";
import { can } from "@/lib/roles";
import { parseKeywords } from "@/lib/seo/analyzer";
import { scoreItem } from "@/lib/seo/score";
import { getSettings } from "@/lib/settings";

export type ItemType = "post" | "page";

const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const Payload = z.object({
  title: z.string().trim().min(1, "Add a title."),
  slug: z.string().trim().regex(slugRe, "Use lowercase letters, numbers and dashes in the permalink."),
  description: z.string().trim().max(400),
  body: z.string(),
  status: z.enum(["draft", "pending", "published"]),
  publishedAt: z.string().optional(),
  categories: z.array(z.string()).default([]),
  tags: z.array(z.string().trim().min(1)).default([]),
  image: z.string().trim().default(""),
  imageAlt: z.string().trim().default(""),
  showToc: z.boolean().default(true),
  focusKeyword: z.string().default(""),
  seoTitle: z.string().default(""),
  seoDescription: z.string().default(""),
  canonicalUrl: z.string().trim().default(""),
  robots: z.string().default("index,follow"),
  schemaType: z.string().default("Article"),
  ogTitle: z.string().default(""),
  ogDescription: z.string().default(""),
  pillar: z.boolean().default(false),
});

export type ContentPayload = z.input<typeof Payload>;
export type SaveResult = { ok?: boolean; id?: string; error?: string; score?: number; savedAt?: string; status?: string };

const table = (t: ItemType) => (t === "post" ? posts : pages);
const capFor = (t: ItemType): "edit_posts" | "edit_pages" => (t === "post" ? "edit_posts" : "edit_pages");

async function usedKeywords(type: ItemType, id: string | null) {
  const db = requireDb();
  const [a, b] = await Promise.all([
    db.select({ id: posts.id, k: posts.focusKeyword }).from(posts).where(ne(posts.status, "trash")),
    db.select({ id: pages.id, k: pages.focusKeyword }).from(pages).where(ne(pages.status, "trash")),
  ]);
  return [...a.map((r) => ({ ...r, t: "post" })), ...b.map((r) => ({ ...r, t: "page" }))]
    .filter((r) => !(r.t === type && r.id === id))
    .map((r) => parseKeywords(r.k)[0])
    .filter(Boolean);
}

/** Authors and contributors may only touch their own items. */
async function assertCanEdit(user: AdminUser, type: ItemType, id: string) {
  if (can(user.role, "edit_others_posts")) return;
  const t = table(type);
  const [row] = await requireDb().select({ authorId: t.authorId }).from(t).where(eq(t.id, id));
  if (!row || row.authorId !== user.id) throw new Error("You are not allowed to edit this item.");
}

function refresh(slug?: string) {
  revalidatePath("/", "layout");
  if (slug) revalidatePath(`/${slug}/`);
}

export async function saveContent(type: ItemType, id: string | null, input: ContentPayload): Promise<SaveResult> {
  const user = await requireCap(capFor(type));
  const parsed = Payload.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(" ") };
  const p = parsed.data;
  const db = requireDb();

  // Contributors can only save drafts or submit for review.
  let status = p.status;
  if (status === "published" && !can(user.role, "publish_posts")) status = "pending";
  if (type === "post") {
    const keys = new Set((await getCategories()).map((c) => c.key));
    p.categories = p.categories.filter((k) => keys.has(k));
    if (!p.categories.length) p.categories = ["foot-health"].filter((k) => keys.has(k));
    if (p.image && !/^(\/uploads\/|\/media\/|https:\/\/)/.test(p.image)) return { error: "Pick the featured image from the Media Library." };
  }

  const settings = await getSettings();
  const result = scoreItem(
    { ...p },
    {
      template: settings.post_title_template,
      vars: settings,
      siteUrl: settings.siteurl,
      usedKeywords: await usedKeywords(type, id),
    },
  );
  const publishedAt = p.publishedAt && !Number.isNaN(Date.parse(p.publishedAt)) ? new Date(p.publishedAt) : new Date();
  const common = {
    slug: p.slug,
    title: p.title,
    description: p.description,
    body: p.body,
    status,
    focusKeyword: parseKeywords(p.focusKeyword).join(","),
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    canonicalUrl: p.canonicalUrl,
    robots: p.robots,
    schemaType: p.schemaType,
    ogTitle: p.ogTitle,
    ogDescription: p.ogDescription,
    pillar: p.pillar,
    seoScore: result.score,
    publishedAt,
    updatedAt: new Date(),
  };

  let newId = id;
  try {
    if (type === "post") {
      const values = {
        ...common,
        description: p.description || p.title,
        categories: p.categories.join(","),
        tags: [...new Set(p.tags)].join(","),
        image: p.image || "/uploads/2026/07/best-running-shoes-for-flat-feet-thumbnail.jpg",
        imageAlt: p.imageAlt,
        tocEnabled: p.showToc,
      };
      if (id) {
        await assertCanEdit(user, type, id);
        await db.update(posts).set(values).where(eq(posts.id, id));
      } else {
        [{ id: newId }] = await db.insert(posts).values({ ...values, authorId: user.id }).returning({ id: posts.id });
      }
    } else if (id) {
      await assertCanEdit(user, type, id);
      await db.update(pages).set(common).where(eq(pages.id, id));
    } else {
      [{ id: newId }] = await db.insert(pages).values({ ...common, authorId: user.id }).returning({ id: pages.id });
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    return { error: /unique/i.test(msg) ? "That permalink is already used. Choose another slug." : msg || "Could not save." };
  }

  // Every save is a revision; the user's autosave is no longer needed.
  await db.insert(revisions).values({ itemType: type, itemId: newId!, kind: "revision", title: p.title, description: p.description, body: p.body, authorId: user.id });
  await db
    .delete(revisions)
    .where(and(eq(revisions.itemType, type), eq(revisions.itemId, newId!), eq(revisions.kind, "autosave"), eq(revisions.authorId, user.id)));

  refresh(p.slug);
  return { ok: true, id: newId!, score: result.score, savedAt: new Date().toISOString(), status };
}

/** Saves a private copy of unsaved changes, like WordPress' autosave. */
export async function autosave(type: ItemType, id: string, data: { title: string; description: string; body: string }) {
  const user = await requireCap(capFor(type));
  await assertCanEdit(user, type, id);
  const db = requireDb();
  const where = and(eq(revisions.itemType, type), eq(revisions.itemId, id), eq(revisions.kind, "autosave"), eq(revisions.authorId, user.id));
  const [existing] = await db.select({ id: revisions.id }).from(revisions).where(where);
  if (existing) {
    await db.update(revisions).set({ ...data, createdAt: new Date() }).where(eq(revisions.id, existing.id));
  } else {
    await db.insert(revisions).values({ itemType: type, itemId: id, kind: "autosave", authorId: user.id, ...data });
  }
  return { savedAt: new Date().toISOString() };
}

export async function discardAutosave(type: ItemType, id: string) {
  const user = await requireUser();
  await requireDb()
    .delete(revisions)
    .where(and(eq(revisions.itemType, type), eq(revisions.itemId, id), eq(revisions.kind, "autosave"), eq(revisions.authorId, user.id)));
}

export async function restoreRevision(revisionId: string) {
  const db = requireDb();
  const [rev] = await db.select().from(revisions).where(eq(revisions.id, revisionId));
  if (!rev) return { error: "Revision not found." };
  const type = rev.itemType as ItemType;
  const user = await requireCap(capFor(type));
  await assertCanEdit(user, type, rev.itemId);
  const t = table(type);
  // Keep the current version as a revision first so the restore can itself be undone.
  const [current] = await db.select({ title: t.title, description: t.description, body: t.body, slug: t.slug }).from(t).where(eq(t.id, rev.itemId));
  if (current) {
    await db.insert(revisions).values({ itemType: type, itemId: rev.itemId, kind: "revision", title: current.title, description: current.description, body: current.body, authorId: user.id });
  }
  await db.update(t).set({ title: rev.title, description: rev.description, body: rev.body, updatedAt: new Date() }).where(eq(t.id, rev.itemId));
  refresh(current?.slug);
  return { ok: true, itemId: rev.itemId };
}

async function setStatus(type: ItemType, ids: string[], status: "trash" | "draft") {
  const user = await requireCap(capFor(type));
  if (!ids.length) return;
  for (const id of ids) await assertCanEdit(user, type, id);
  const t = table(type);
  await requireDb().update(t).set({ status, updatedAt: new Date() }).where(inArray(t.id, ids));
  refresh();
}

export async function trashItems(type: ItemType, ids: string[]) {
  await setStatus(type, ids, "trash");
}

export async function restoreItems(type: ItemType, ids: string[]) {
  await setStatus(type, ids, "draft");
}

export async function deleteItems(type: ItemType, ids: string[]) {
  const user = await requireCap(capFor(type));
  if (!ids.length) return;
  for (const id of ids) await assertCanEdit(user, type, id);
  const db = requireDb();
  const t = table(type);
  await db.delete(t).where(and(inArray(t.id, ids), eq(t.status, "trash")));
  await db.delete(revisions).where(and(eq(revisions.itemType, type), inArray(revisions.itemId, ids)));
  refresh();
}

/** Posts > Bulk actions > Edit. Adds categories and tags, and optionally changes status. */
export async function bulkEditPosts(ids: string[], change: { addCategories: string[]; removeCategories: string[]; addTags: string[]; removeTags: string[]; status: string }) {
  const user = await requireCap("edit_posts");
  if (!ids.length) return { error: "No posts selected." };
  const db = requireDb();
  const rows = await db.select().from(posts).where(inArray(posts.id, ids));
  const lower = (a: string[]) => new Set(a.map((x) => x.toLowerCase()));
  const rmTags = lower(change.removeTags);
  for (const r of rows) {
    if (!can(user.role, "edit_others_posts") && r.authorId !== user.id) continue;
    const cats = new Set(r.categories.split(",").filter(Boolean));
    change.addCategories.forEach((c) => cats.add(c));
    change.removeCategories.forEach((c) => cats.delete(c));
    if (!cats.size) cats.add(r.categories.split(",")[0] || "foot-health");
    const tags = r.tags.split(",").map((t) => t.trim()).filter((t) => t && !rmTags.has(t.toLowerCase()));
    for (const t of change.addTags) if (!tags.some((x) => x.toLowerCase() === t.toLowerCase())) tags.push(t);
    let status = r.status;
    if (["draft", "pending", "published"].includes(change.status)) status = change.status as typeof status;
    if (status === "published" && !can(user.role, "publish_posts")) status = r.status;
    await db.update(posts).set({ categories: [...cats].join(","), tags: tags.join(","), status, updatedAt: new Date() }).where(eq(posts.id, r.id));
  }
  refresh();
  return { ok: true };
}

/** Renders the Visual tab. Product blocks use a plain preview card here. */
export async function previewHtml(md: string) {
  await requireUser();
  const ids = productIds(md);
  const products = new Map((await getProductsByIds(ids)).map((p) => [p.id, p]));
  const html = expandBlocks(renderMarkdown(md));
  return html.replace(/<p>\s*\[product\s+id=(?:&quot;|")([^"&]+)(?:&quot;|")\s*\]\s*<\/p>/gi, (_, id: string) => {
    const p = products.get(id);
    if (!p) return `<div style="border:1px dashed #d63638;padding:10px;color:#d63638">Unknown product ${id}</div>`;
    return `<div style="display:flex;gap:16px;border:1px solid #dcdcde;border-radius:10px;padding:14px;margin:1em 0;font-family:sans-serif"><a href="${p.url}" rel="sponsored nofollow noopener" target="_blank"><img src="${p.image}" alt="${p.imageAlt ?? ""}" style="width:110px;height:110px;object-fit:contain" /></a><div><strong>${p.name}</strong>${p.price ? `<div>${p.price}</div>` : ""}<div style="margin-top:8px"><a href="${p.url}" style="background:#e5482d;color:#fff;padding:6px 14px;border-radius:999px;text-decoration:none">${p.buttonLabel}</a></div></div></div>`;
  });
}

export async function listRevisions(type: ItemType, id: string) {
  await requireCap(capFor(type));
  return requireDb()
    .select({ id: revisions.id, kind: revisions.kind, createdAt: revisions.createdAt, authorId: revisions.authorId })
    .from(revisions)
    .where(and(eq(revisions.itemType, type), eq(revisions.itemId, id)))
    .orderBy(desc(revisions.createdAt));
}
