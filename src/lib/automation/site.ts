/**
 * Site adapter for the automation API: how flatfeetrunningshoes.com stores articles and products.
 * The routes and rules are in ./handler.ts, which is the same in every site.
 */
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireDb } from "../../db";
import { posts as postTable, products as productTable } from "../../db/schema";
import {
  iso,
  joinLines,
  type AutomationPost,
  type AutomationProduct,
  type DraftInput,
  type ProductInput,
  type SiteAdapter,
} from "./handler";

const T = postTable;
type Row = typeof T.$inferSelect;

const database = () => requireDb();

/** Markdown bodies are stored as sent; the site renders Markdown without raw HTML. */
const clean = (body: string) => body;

function toPost(r: Row, withBody = false): AutomationPost {
  return {
    id: String(r.id),
    slug: r.slug,
    title: r.title,
    status: r.status === "published" ? "published" : r.status === "draft" ? "draft" : "other",
    path: "/" + r.slug + "/",
    publishedAt: iso(r.publishedAt),
    updatedAt: iso(r.updatedAt),
    excerpt: r.description ?? "",
    focusKeyword: r.focusKeyword ?? "",
    ...(withBody && { body: r.body }),
  };
}

const isArticle = undefined;

const P = productTable;
type ProductRow = { id: string; name: string; url: string };
const toProduct = (p: ProductRow): AutomationProduct => ({ id: String(p.id), name: p.name, url: p.url, embed: `[product id="${p.id}"]` });
const productColumns = { id: P.id, name: P.name, url: P.url };
function productFields(v: Partial<ProductInput>) {
  return {
    ...(v.name !== undefined && { name: v.name }),
    ...(v.url !== undefined && { url: v.url }),
    ...(v.image !== undefined && { image: v.image }),
    ...(v.imageAlt !== undefined && { imageAlt: v.imageAlt }),
    ...(v.description !== undefined && { description: v.description }),
    ...(v.badge !== undefined && { badge: v.badge }),
    ...(v.pros !== undefined && { pros: joinLines(v.pros) }),
    ...(v.cons !== undefined && { cons: joinLines(v.cons) }),
    ...(v.buttonText !== undefined && { buttonText: v.buttonText }),
  };
}
const products: SiteAdapter["products"] = {
  embedExample: toProduct({ id: "00000000-0000-0000-0000-000000000000", name: "", url: "" }).embed,
  notes: "Put the shortcode on its own line in the Markdown body.",
  async list() {
    const rows = await database().select(productColumns).from(P).orderBy(desc(P.id));
    return rows.map(toProduct);
  },
  async create(v) {
    const [row] = await database().insert(P)
      .values({ ...productFields(v), name: v.name, url: v.url })
      .returning(productColumns);
    return toProduct(row);
  },
  async update(id, v) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const n = id;
    const [row] = await database().update(P)
      .set({ ...productFields(v), updatedAt: new Date() })
      .where(eq(P.id, n))
      .returning(productColumns);
    return row ? toProduct(row) : null;
  },
};

export const site: SiteAdapter = {
  site: "flatfeetrunningshoes.com",
  bodyFormat: "markdown",
  products,

  async listPosts({ status, limit, offset }) {
    const byStatus = status === "published" ? eq(T.status, "published") : status === "draft" ? eq(T.status, "draft") : undefined;
    const rows = await database()
      .select()
      .from(T)
      .where(and(isArticle, byStatus))
      .orderBy(desc(T.publishedAt), T.slug)
      .limit(limit)
      .offset(offset);
    return rows.map((r) => toPost(r));
  },

  async getPost(slug) {
    const [row] = await database().select().from(T).where(and(isArticle, eq(T.slug, slug))).limit(1);
    return row ? toPost(row, true) : null;
  },

  async updateBody(slug, body) {
    const [row] = await database()
      .update(T)
      .set({ body: clean(body), updatedAt: new Date() })
      .where(and(isArticle, eq(T.slug, slug)))
      .returning();
    return row ? toPost(row, true) : null;
  },

  async createDraft(input: DraftInput) {
    const [row] = await database()
      .insert(T)
      .values({ slug: input.slug, title: input.title, description: input.excerpt, categories: input.category ?? "", image: "", body: clean(input.body), status: "draft" as const })
      .returning();
    return toPost(row, true);
  },

  revalidate(path) {
    if (path) revalidatePath(path);
    revalidatePath("/", "layout");
  },
};
