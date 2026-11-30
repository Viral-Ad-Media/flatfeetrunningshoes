import { requireDb } from "@/db";
import { categoriesTable, media, pages, posts, products, redirects, settings, tagsTable } from "@/db/schema";
import { requireCap } from "@/lib/admin";

export const dynamic = "force-dynamic";

const KINDS = ["posts", "pages", "categories", "tags", "products", "redirects", "settings", "media"] as const;
type Kind = (typeof KINDS)[number];

/** Tools > Export: downloads site content as one JSON file (like WordPress's WXR export). */
export async function GET(req: Request) {
  await requireCap("manage_options");
  const db = requireDb();
  const want = new URL(req.url).searchParams.get("content") ?? "all";
  const include = (k: Kind) => want === "all" || want === k;
  const out: Record<string, unknown> = { format: "flatfeet-export", version: 1, exportedAt: new Date().toISOString() };
  if (include("posts")) out.posts = await db.select().from(posts);
  if (include("pages")) out.pages = await db.select().from(pages);
  if (include("categories")) out.categories = await db.select().from(categoriesTable);
  if (include("tags")) out.tags = await db.select().from(tagsTable);
  if (include("products")) out.products = await db.select().from(products);
  if (include("redirects")) out.redirects = await db.select().from(redirects);
  if (include("settings")) out.settings = await db.select().from(settings);
  if (include("media"))
    out.media = await db
      .select({ url: media.url, filename: media.filename, mime: media.mime, size: media.size, alt: media.alt, title: media.title, caption: media.caption })
      .from(media);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="flatfeet-${want}-${date}.json"`,
      "cache-control": "no-store",
    },
  });
}
