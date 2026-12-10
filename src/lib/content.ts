import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";

import { categoriesTable, pages, posts, type PageRow } from "@/db/schema";
import { categories as staticCategories, type Category } from "./site";

export type Post = {
  slug: string;
  title: string;
  description: string;
  categories: string[];
  image: string;
  imageAlt: string;
  body: string;
  publishedAt: string;
  updatedAt: string;
  /** Tag names */
  tags: string[];
  /** Show the "On this page" table of contents. Treat undefined as true. */
  showToc?: boolean;
  /** Rank Math fields. Empty strings mean "use the default". */
  focusKeyword: string;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  robots: string;
  schemaType: string;
  ogTitle: string;
  ogDescription: string;
};

const CONTENT_DIR = path.join(process.cwd(), "content", "posts");

/** Minimal frontmatter parser: `key: value` lines between --- fences. */
export function parsePostFile(raw: string, slug: string): Post {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`Missing frontmatter in ${slug}`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  return {
    slug,
    title: meta.title,
    description: meta.description,
    categories: (meta.categories ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    image: meta.image,
    imageAlt: meta.imageAlt ?? meta.title,
    body: m[2].trim(),
    publishedAt: meta.published,
    updatedAt: meta.updated ?? meta.published,
    tags: (meta.tags ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    showToc: meta.showToc !== "false",
    focusKeyword: meta.focusKeyword ?? "",
    seoTitle: meta.seoTitle ?? "",
    seoDescription: meta.seoDescription ?? "",
    canonicalUrl: meta.canonicalUrl ?? "",
    robots: meta.robots ?? "index,follow",
    schemaType: meta.schemaType ?? "Article",
    ogTitle: meta.ogTitle ?? "",
    ogDescription: meta.ogDescription ?? "",
  };
}

export function readFilePosts(): Post[] {
  return fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => parsePostFile(fs.readFileSync(path.join(CONTENT_DIR, f), "utf8"), f.replace(/\.md$/, "")));
}

function fromRow(r: typeof posts.$inferSelect): Post {
  return {
    slug: r.slug,
    title: r.title,
    description: r.description,
    categories: r.categories.split(",").map((s) => s.trim()).filter(Boolean),
    image: r.image,
    imageAlt: r.imageAlt,
    body: r.body,
    publishedAt: r.publishedAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    tags: r.tags.split(",").map((s) => s.trim()).filter(Boolean),
    showToc: r.tocEnabled,
    focusKeyword: r.focusKeyword,
    seoTitle: r.seoTitle,
    seoDescription: r.seoDescription,
    canonicalUrl: r.canonicalUrl,
    robots: r.robots,
    schemaType: r.schemaType,
    ogTitle: r.ogTitle,
    ogDescription: r.ogDescription,
  };
}

const byDateDesc = (a: Post, b: Post) => b.publishedAt.localeCompare(a.publishedAt);

/**
 * Published posts. Reads Neon when DATABASE_URL is set; otherwise falls back to
 * the Markdown files in content/posts (which are also what `npm run db:seed` loads).
 */
export const getAllPosts = cache(async (): Promise<Post[]> => {
  if (db) {
    // The Neon HTTP driver occasionally fails a request outright (logged in production
    // since 1 December as "posts query failed"), so try twice. If both fail on a deployment,
    // where the Markdown files are not in the bundle, rethrow the database error: a cached
    // page then keeps serving its last good copy instead of being replaced by an empty one.
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const rows = await db
          .select()
          .from(posts)
          .where(eq(posts.status, "published"))
          .orderBy(desc(posts.publishedAt));
        if (rows.length) return rows.map(fromRow);
        break;
      } catch (e) {
        const cause = (e as { cause?: unknown }).cause;
        console.error(
          `posts query failed (attempt ${attempt} of 2):`,
          cause instanceof Error ? cause.message : (cause ?? (e as Error).message),
        );
        if (attempt === 1) await new Promise((r) => setTimeout(r, 250));
        else if (!fs.existsSync(CONTENT_DIR)) throw e;
      }
    }
  }
  // Used when there is no database (local development) or it has not had
  // drizzle/0001_wp_admin.sql applied yet.
  return readFilePosts().sort(byDateDesc);
});

export async function getPost(slug: string) {
  return (await getAllPosts()).find((p) => p.slug === slug) ?? null;
}

/**
 * Category hubs. Reads the categories table (edited under Posts > Categories)
 * and falls back to the built-in list in src/lib/site.ts.
 */
export const getCategories = cache(async (): Promise<Category[]> => {
  if (db) {
    try {
      const rows = await db.select().from(categoriesTable).orderBy(categoriesTable.sortOrder);
      if (rows.length) {
        return rows.map((r) => ({ key: r.key, path: r.path, title: r.title, intro: r.intro, parent: r.parent ?? undefined }));
      }
    } catch {
      // Table not created yet.
    }
  }
  return staticCategories;
});

export async function getCategoryMaps() {
  const list = await getCategories();
  return { list, byPath: new Map(list.map((c) => [c.path, c])), byKey: new Map(list.map((c) => [c.key, c])) };
}

export async function getPostsForCategory(categoryPath: string) {
  const all = await getAllPosts();
  if (categoryPath === "blog") return all;
  const list = await getCategories();
  const keys = new Set(
    list.filter((c) => c.path === categoryPath || c.path.startsWith(categoryPath + "/")).map((c) => c.key),
  );
  return all.filter((p) => p.categories.some((c) => keys.has(c)));
}

export async function getRelated(post: Post, n = 3) {
  const all = await getAllPosts();
  const scored = all
    .filter((p) => p.slug !== post.slug)
    .map((p) => ({ p, s: p.categories.filter((c) => post.categories.includes(c)).length }))
    .sort((a, b) => b.s - a.s);
  return scored.slice(0, n).map((x) => x.p);
}

export const tagSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

export async function getPostsForTag(slug: string) {
  return (await getAllPosts()).filter((p) => p.tags.some((t) => tagSlug(t) === slug));
}

export function readingTime(body: string) {
  return Math.max(1, Math.round(body.split(/\s+/).length / 220));
}

/** A published page made under Pages in the admin, or null. */
export async function getPage(slug: string): Promise<PageRow | null> {
  if (!db) return null;
  try {
    const [row] = await db.select().from(pages).where(and(eq(pages.slug, slug), eq(pages.status, "published"))).limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}
