import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { pages } from "@/db/schema";
import { getAllPosts, getCategories } from "@/lib/content";
import { site } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories] = await Promise.all([getAllPosts(), getCategories()]);
  let pageRows: { slug: string; updatedAt: Date; robots: string }[] = [];
  if (db) {
    try {
      pageRows = await db.select({ slug: pages.slug, updatedAt: pages.updatedAt, robots: pages.robots }).from(pages).where(and(eq(pages.status, "published")));
    } catch {}
  }
  const indexable = (robots: string) => !robots.toLowerCase().includes("noindex");
  return [
    { url: `${site.url}/`, changeFrequency: "weekly", priority: 1 },
    ...categories.map((c) => ({ url: `${site.url}/${c.path}/`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...posts
      .filter((p) => indexable(p.robots) && !p.canonicalUrl)
      .map((p) => ({ url: `${site.url}/${p.slug}/`, lastModified: p.updatedAt, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...pageRows
      .filter((p) => indexable(p.robots))
      .map((p) => ({ url: `${site.url}/${p.slug}/`, lastModified: p.updatedAt, changeFrequency: "yearly" as const, priority: 0.4 })),
  ];
}
