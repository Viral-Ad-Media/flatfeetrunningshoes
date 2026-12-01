"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireDb } from "@/db";
import { categoriesTable, posts, tagsTable } from "@/db/schema";
import { requireCap } from "@/lib/admin";
import { getCategories, tagSlug } from "@/lib/content";

type State = { ok?: boolean; error?: string; message?: string };
const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The table is seeded from the built-in list the first time anything is edited. */
async function ensureSeeded() {
  const db = requireDb();
  if ((await db.$count(categoriesTable)) > 0) return;
  const list = await getCategories();
  await db.insert(categoriesTable).values(list.map((c, i) => ({ key: c.key, path: c.path, title: c.title, intro: c.intro, parent: c.parent ?? null, sortOrder: i })));
}

export async function saveCategory(originalKey: string | null, _prev: State, form: FormData): Promise<State> {
  await requireCap("manage_categories");
  await ensureSeeded();
  const db = requireDb();
  const title = String(form.get("name") ?? "").trim();
  const slug = String(form.get("slug") ?? "").trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const parent = String(form.get("parent") ?? "") || null;
  const intro = String(form.get("description") ?? "").trim();
  if (!title) return { error: "A name is required for this term." };
  if (!slugRe.test(slug)) return { error: "The slug can only contain lowercase letters, numbers and dashes." };
  const all = await db.select().from(categoriesTable);
  const parentRow = parent ? all.find((c) => c.path === parent) : null;
  const path = parentRow ? `${parentRow.path}/${slug}` : slug;
  if (originalKey) {
    const current = all.find((c) => c.key === originalKey);
    if (!current) return { error: "Category not found." };
    if (parentRow && (parentRow.path === current.path || parentRow.path.startsWith(current.path + "/"))) return { error: "A category can't be its own parent." };
    if (all.some((c) => c.path === path && c.key !== originalKey)) return { error: "A category with that slug already exists here." };
    // Children follow their parent's new path.
    for (const c of all.filter((c) => c.path.startsWith(current.path + "/"))) {
      await db.update(categoriesTable).set({ path: path + c.path.slice(current.path.length), parent: c.parent === current.path ? path : (c.parent ?? "").replace(current.path, path) }).where(eq(categoriesTable.key, c.key));
    }
    await db.update(categoriesTable).set({ title, path, parent: parentRow?.path ?? null, intro }).where(eq(categoriesTable.key, originalKey));
  } else {
    let key = slug;
    while (all.some((c) => c.key === key)) key = `${slug}-${Math.random().toString(36).slice(2, 5)}`;
    if (all.some((c) => c.path === path)) return { error: "A category with that name already exists." };
    await db.insert(categoriesTable).values({ key, path, title, intro, parent: parentRow?.path ?? null, sortOrder: all.length });
  }
  revalidatePath("/", "layout");
  return { ok: true, message: originalKey ? "Category updated." : "Category added." };
}

export async function deleteCategories(keys: string[]) {
  await requireCap("manage_categories");
  await ensureSeeded();
  const db = requireDb();
  const protectedKeys = new Set(["blog", "foot-health"]);
  const del = keys.filter((k) => !protectedKeys.has(k));
  if (!del.length) return { error: "The default categories can't be deleted." };
  const all = await db.select().from(categoriesTable);
  // Like WordPress, posts left without a category go to the default one.
  for (const p of await db.select({ id: posts.id, categories: posts.categories }).from(posts)) {
    const cats = p.categories.split(",").filter((c) => c && !del.includes(c));
    if (cats.join(",") !== p.categories) await db.update(posts).set({ categories: (cats.length ? cats : ["foot-health"]).join(",") }).where(eq(posts.id, p.id));
  }
  // Children move up to the deleted category's parent.
  for (const k of del) {
    const c = all.find((x) => x.key === k);
    if (!c) continue;
    for (const child of all.filter((x) => x.parent === c.path)) {
      const newPath = c.parent ? `${c.parent}/${child.path.split("/").pop()}` : child.path.split("/").pop()!;
      await db.update(categoriesTable).set({ parent: c.parent, path: newPath }).where(eq(categoriesTable.key, child.key));
    }
  }
  await db.delete(categoriesTable).where(inArray(categoriesTable.key, del));
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ---------- tags ---------- */

async function rewriteTags(fn: (tags: string[]) => string[]) {
  const db = requireDb();
  for (const p of await db.select({ id: posts.id, tags: posts.tags }).from(posts)) {
    const before = p.tags.split(",").map((t) => t.trim()).filter(Boolean);
    const after = [...new Map(fn(before).map((t) => [t.toLowerCase(), t])).values()];
    if (after.join(",") !== before.join(",")) await db.update(posts).set({ tags: after.join(",") }).where(eq(posts.id, p.id));
  }
}

export async function saveTag(originalSlug: string | null, _prev: State, form: FormData): Promise<State> {
  await requireCap("manage_categories");
  const db = requireDb();
  const name = String(form.get("name") ?? "").trim().replace(/,/g, " ");
  const description = String(form.get("description") ?? "").trim();
  if (!name) return { error: "A name is required for this term." };
  const slug = tagSlug(name);
  if (originalSlug && originalSlug !== slug) {
    // Renaming merges into an existing tag of the same name, like WordPress.
    await rewriteTags((tags) => tags.map((t) => (tagSlug(t) === originalSlug ? name : t)));
    await db.delete(tagsTable).where(eq(tagsTable.slug, originalSlug));
  } else if (originalSlug) {
    await rewriteTags((tags) => tags.map((t) => (tagSlug(t) === originalSlug ? name : t)));
  }
  await db.insert(tagsTable).values({ slug, name, description }).onConflictDoUpdate({ target: tagsTable.slug, set: { name, description } });
  revalidatePath("/", "layout");
  return { ok: true, message: originalSlug ? "Tag updated." : "Tag added." };
}

export async function deleteTags(slugs: string[]) {
  await requireCap("manage_categories");
  await rewriteTags((tags) => tags.filter((t) => !slugs.includes(tagSlug(t))));
  if (slugs.length) await requireDb().delete(tagsTable).where(inArray(tagsTable.slug, slugs));
  revalidatePath("/", "layout");
  return { ok: true };
}
