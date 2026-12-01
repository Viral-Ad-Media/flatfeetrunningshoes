import "server-only";
import { and, count, desc, eq, ne } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { requireDb } from "@/db";
import { pages, posts, products, revisions } from "@/db/schema";
import type { AdminUser } from "@/lib/admin";
import { getCategories } from "@/lib/content";
import { getLibrary } from "@/lib/media";
import { can } from "@/lib/roles";
import { parseKeywords } from "@/lib/seo/analyzer";
import { getSettings } from "@/lib/settings";
import type { EditorValues } from "@/components/admin/editor";
import type { ItemType } from "./content-actions";

/** Everything the post/page editor needs, loaded on the server. */
export async function loadEditor(type: ItemType, id: string | null, user: AdminUser) {
  const db = requireDb();
  const settings = await getSettings();
  let initial: EditorValues = {
    title: "",
    slug: "",
    description: "",
    body: "",
    status: "draft",
    categories: [],
    tags: [],
    image: "",
    imageAlt: "",
    showToc: true,
    focusKeyword: "",
    seoTitle: "",
    seoDescription: "",
    canonicalUrl: "",
    robots: "index,follow",
    schemaType: type === "post" ? settings.default_schema : "WebPage",
    ogTitle: "",
    ogDescription: "",
    pillar: false,
  };
  let lastSaved: string | null = null;
  let authorId: string | null = user.id;
  if (id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    if (type === "post") {
      const [r] = await db.select().from(posts).where(eq(posts.id, id));
      if (!r) notFound();
      authorId = r.authorId;
      initial = {
        ...initial,
        ...r,
        status: r.status === "trash" ? "draft" : r.status,
        categories: r.categories.split(",").filter(Boolean),
        tags: r.tags.split(",").map((t) => t.trim()).filter(Boolean),
        showToc: r.tocEnabled,
        publishedAt: r.publishedAt.toISOString(),
      };
      lastSaved = r.updatedAt.toISOString();
    } else {
      const [r] = await db.select().from(pages).where(eq(pages.id, id));
      if (!r) notFound();
      authorId = r.authorId;
      initial = { ...initial, ...r, status: r.status === "trash" ? "draft" : r.status, categories: [], tags: [], publishedAt: r.publishedAt.toISOString() };
      lastSaved = r.updatedAt.toISOString();
    }
    if (!can(user.role, "edit_others_posts") && authorId !== user.id) redirect(`/admin/${type}s/?denied=1`);
  }

  const [cats, library, productRows, postKw, pageKw, tagRows] = await Promise.all([
    getCategories(),
    getLibrary(),
    db.select({ id: products.id, name: products.name }).from(products).orderBy(products.name),
    db.select({ id: posts.id, k: posts.focusKeyword }).from(posts).where(ne(posts.status, "trash")),
    db.select({ id: pages.id, k: pages.focusKeyword }).from(pages).where(ne(pages.status, "trash")),
    db.select({ tags: posts.tags }).from(posts),
  ]);
  const usedKeywords = [
    ...postKw.filter((r) => !(type === "post" && r.id === id)),
    ...pageKw.filter((r) => !(type === "page" && r.id === id)),
  ]
    .map((r) => parseKeywords(r.k)[0])
    .filter(Boolean);
  const allTags = [...new Set(tagRows.flatMap((r) => r.tags.split(",").map((t) => t.trim()).filter(Boolean)))].sort();

  let revisionCount = 0;
  let autosaved: { title: string; description: string; body: string; createdAt: string } | null = null;
  if (id) {
    [{ n: revisionCount }] = await db
      .select({ n: count() })
      .from(revisions)
      .where(and(eq(revisions.itemType, type), eq(revisions.itemId, id), eq(revisions.kind, "revision")));
    const [a] = await db
      .select()
      .from(revisions)
      .where(and(eq(revisions.itemType, type), eq(revisions.itemId, id), eq(revisions.kind, "autosave"), eq(revisions.authorId, user.id)))
      .orderBy(desc(revisions.createdAt))
      .limit(1);
    if (a && lastSaved && a.createdAt.getTime() > Date.parse(lastSaved) && (a.body !== initial.body || a.title !== initial.title)) {
      autosaved = { title: a.title, description: a.description, body: a.body, createdAt: a.createdAt.toISOString() };
    }
  }

  return {
    type,
    id,
    initial,
    categories: cats,
    allTags,
    media: library,
    products: productRows,
    usedKeywords,
    titleTemplate: settings.post_title_template,
    vars: { title_separator: settings.title_separator, blogname: settings.blogname, blogdescription: settings.blogdescription },
    siteUrl: settings.siteurl,
    canPublish: can(user.role, "publish_posts"),
    revisionCount,
    autosaved,
    lastSaved,
    authorName: user.name,
  };
}
