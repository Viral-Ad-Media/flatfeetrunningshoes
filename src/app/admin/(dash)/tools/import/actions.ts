"use server";

import { revalidatePath } from "next/cache";
import { requireDb } from "@/db";
import { categoriesTable, media, pages, posts, products, redirects, settings, tagsTable } from "@/db/schema";
import { requireCap } from "@/lib/admin";
import { eq } from "drizzle-orm";

type Row = Record<string, unknown>;
export type ImportResult = { ok?: boolean; error?: string; counts?: Record<string, number> };

const str = (v: unknown, d = "") => (typeof v === "string" ? v : v == null ? d : String(v));
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const date = (v: unknown) => {
  const d = typeof v === "string" || typeof v === "number" ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d : new Date();
};
const STATUSES = ["draft", "pending", "published", "trash"] as const;
const status = (v: unknown, d: (typeof STATUSES)[number]) => (STATUSES.includes(v as never) ? (v as (typeof STATUSES)[number]) : d);
const rows = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((r): r is Row => !!r && typeof r === "object") : []);

function seo(r: Row, schemaDefault: string) {
  return {
    focusKeyword: str(r.focusKeyword),
    seoTitle: str(r.seoTitle),
    seoDescription: str(r.seoDescription),
    canonicalUrl: str(r.canonicalUrl),
    robots: str(r.robots, "index,follow"),
    schemaType: str(r.schemaType, schemaDefault),
    ogTitle: str(r.ogTitle),
    ogDescription: str(r.ogDescription),
    pillar: bool(r.pillar, false),
    seoScore: num(r.seoScore, 0),
  };
}

/** Tools > Import: reads a file made by Tools > Export. Existing items with the same slug/key are updated. */
export async function importSite(_prev: ImportResult, form: FormData): Promise<ImportResult> {
  await requireCap("manage_options");
  const file = form.get("import");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file to import." };
  let data: Row;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return { error: "That file is not valid JSON." };
  }
  if (data?.format !== "flatfeet-export") return { error: "That file was not made by Tools › Export." };

  const db = requireDb();
  const counts: Record<string, number> = {};
  const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);

  for (const r of rows(data.categories)) {
    if (!r.key || !r.path || !r.title) continue;
    const v = { key: str(r.key), path: str(r.path), title: str(r.title), intro: str(r.intro), parent: r.parent ? str(r.parent) : null, sortOrder: num(r.sortOrder, 0) };
    await db.insert(categoriesTable).values(v).onConflictDoUpdate({ target: categoriesTable.key, set: v });
    bump("categories");
  }
  for (const r of rows(data.tags)) {
    if (!r.slug || !r.name) continue;
    const v = { slug: str(r.slug), name: str(r.name), description: str(r.description) };
    await db.insert(tagsTable).values(v).onConflictDoUpdate({ target: tagsTable.slug, set: v });
    bump("tags");
  }
  for (const r of rows(data.posts)) {
    if (!r.slug || !r.title) continue;
    const v = {
      slug: str(r.slug),
      title: str(r.title),
      description: str(r.description),
      categories: str(r.categories, "foot-health") || "foot-health",
      tags: str(r.tags),
      image: str(r.image),
      imageAlt: str(r.imageAlt),
      body: str(r.body),
      status: status(r.status, "draft"),
      tocEnabled: bool(r.tocEnabled, true),
      ...seo(r, "Article"),
      publishedAt: date(r.publishedAt),
      updatedAt: new Date(),
    };
    await db.insert(posts).values(v).onConflictDoUpdate({ target: posts.slug, set: v });
    bump("posts");
  }
  for (const r of rows(data.pages)) {
    if (!r.slug || !r.title) continue;
    const v = {
      slug: str(r.slug),
      title: str(r.title),
      description: str(r.description),
      body: str(r.body),
      status: status(r.status, "draft"),
      ...seo(r, "WebPage"),
      publishedAt: date(r.publishedAt),
      updatedAt: new Date(),
    };
    await db.insert(pages).values(v).onConflictDoUpdate({ target: pages.slug, set: v });
    bump("pages");
  }
  for (const r of rows(data.products)) {
    if (!r.name || !r.url) continue;
    const v = {
      name: str(r.name),
      url: str(r.url),
      image: str(r.image),
      imageAlt: str(r.imageAlt),
      price: str(r.price),
      rating: str(r.rating),
      badge: str(r.badge),
      description: str(r.description),
      pros: str(r.pros),
      cons: str(r.cons),
      buttonText: str(r.buttonText, "Check price"),
      design: str(r.design, "{}"),
      updatedAt: new Date(),
    };
    // Keep ids so [product id="..."] blocks in imported posts still match.
    const id = typeof r.id === "string" && /^[0-9a-f-]{36}$/i.test(r.id) ? r.id : undefined;
    if (id) await db.insert(products).values({ id, ...v }).onConflictDoUpdate({ target: products.id, set: v });
    else await db.insert(products).values(v);
    bump("products");
  }
  for (const r of rows(data.redirects)) {
    if (!r.source || !r.destination) continue;
    const v = { source: str(r.source), destination: str(r.destination), code: num(r.code, 301) === 302 ? 302 : 301, enabled: bool(r.enabled, true) };
    await db.insert(redirects).values(v).onConflictDoUpdate({ target: redirects.source, set: v });
    bump("redirects");
  }
  for (const r of rows(data.settings)) {
    if (!r.key || typeof r.value !== "string") continue;
    await db.insert(settings).values({ key: str(r.key), value: r.value }).onConflictDoUpdate({ target: settings.key, set: { value: r.value } });
    bump("settings");
  }
  // Media: only update details of files this site already has.
  for (const r of rows(data.media)) {
    if (!r.url) continue;
    const res = await db
      .update(media)
      .set({ alt: str(r.alt), title: str(r.title), caption: str(r.caption) })
      .where(eq(media.url, str(r.url)))
      .returning({ id: media.id });
    if (res.length) bump("media");
  }

  revalidatePath("/", "layout");
  return { ok: true, counts };
}
