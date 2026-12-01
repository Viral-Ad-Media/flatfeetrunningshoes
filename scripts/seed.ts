/**
 * Loads the site's starting content into the database. Safe to re-run:
 * posts with the same slug are updated, and existing categories, media details
 * and settings changed in the admin are kept.
 *   npm run db:seed
 */
import { requireDb } from "../src/db";
import { categoriesTable, media, posts, settings } from "../src/db/schema";
import { readFilePosts } from "../src/lib/content";
import { DEFAULT_SETTINGS } from "../src/lib/settings";
import { categories } from "../src/lib/site";
import { scoreItem } from "../src/lib/seo/score";
import { parseKeywords } from "../src/lib/seo/analyzer";
import { bundledUploads } from "../src/lib/uploads-fs";

async function main() {
  const db = requireDb();

  // Categories (Posts > Categories). Only adds missing ones.
  await db
    .insert(categoriesTable)
    .values(categories.map((c, i) => ({ key: c.key, path: c.path, title: c.title, intro: c.intro, parent: c.parent ?? null, sortOrder: i })))
    .onConflictDoNothing();

  // Media library rows for files shipped in public/uploads.
  const uploads = bundledUploads();
  for (const u of uploads) {
    await db.insert(media).values({ url: u.url, filename: u.filename, mime: u.mime, size: u.size, createdAt: u.mtime }).onConflictDoNothing();
  }

  const items = readFilePosts();
  const vars = { title_separator: DEFAULT_SETTINGS.title_separator, blogname: DEFAULT_SETTINGS.blogname, blogdescription: DEFAULT_SETTINGS.blogdescription };
  for (const p of items) {
    const usedKeywords = items.filter((o) => o.slug !== p.slug).map((o) => parseKeywords(o.focusKeyword)[0] ?? "").filter(Boolean);
    const { score } = scoreItem(p, { template: DEFAULT_SETTINGS.post_title_template, vars, siteUrl: DEFAULT_SETTINGS.siteurl, usedKeywords });
    const values = {
      slug: p.slug,
      title: p.title,
      description: p.description,
      categories: p.categories.join(","),
      tags: p.tags.join(", "),
      image: p.image,
      imageAlt: p.imageAlt,
      body: p.body,
      status: "published" as const,
      tocEnabled: p.showToc !== false,
      focusKeyword: p.focusKeyword,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
      canonicalUrl: p.canonicalUrl,
      robots: p.robots || "index,follow",
      schemaType: p.schemaType || "Article",
      ogTitle: p.ogTitle,
      ogDescription: p.ogDescription,
      seoScore: score,
      publishedAt: new Date(p.publishedAt),
      updatedAt: new Date(p.updatedAt),
    };
    const { slug: _slug, ...update } = values;
    void _slug;
    await db.insert(posts).values(values).onConflictDoUpdate({ target: posts.slug, set: update });
    console.log(`seeded ${p.slug} (SEO ${score})`);
  }

  // Default menus and widgets, only if they were never saved in the admin.
  for (const key of ["menu_primary", "menu_footer", "widgets"] as const) {
    await db.insert(settings).values({ key, value: DEFAULT_SETTINGS[key] }).onConflictDoNothing();
  }
  console.log(`Done: ${items.length} posts, ${categories.length} categories, ${uploads.length} media files.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
