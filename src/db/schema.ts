import { pgTable, text, timestamp, boolean, uuid, integer, customType } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/* ---------- Better Auth tables ---------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** WordPress role: administrator, editor, author, contributor or subscriber. */
  role: text("role").notNull().default("subscriber"),
  bio: text("bio").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/* ---------- Site content ---------- */

/** Rank Math style SEO fields shared by posts and pages. */
const seoColumns = {
  /** Comma separated. The first keyword is the primary one, like Rank Math. */
  focusKeyword: text("focus_keyword").notNull().default(""),
  seoTitle: text("seo_title").notNull().default(""),
  seoDescription: text("seo_description").notNull().default(""),
  canonicalUrl: text("canonical_url").notNull().default(""),
  robots: text("robots").notNull().default("index,follow"),
  /** Article, BlogPosting, NewsArticle, WebPage or None */
  schemaType: text("schema_type").notNull().default("Article"),
  ogTitle: text("og_title").notNull().default(""),
  ogDescription: text("og_description").notNull().default(""),
  pillar: boolean("pillar").notNull().default(false),
  /** Last Rank Math style score (0-100), saved with the post for list views. */
  seoScore: integer("seo_score").notNull().default(0),
};

export const posts = pgTable("posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  /** Excerpt / summary shown under the title */
  description: text("description").notNull(),
  /** Category keys, comma separated */
  categories: text("categories").notNull(),
  /** Tag names, comma separated */
  tags: text("tags").notNull().default(""),
  image: text("image").notNull(),
  imageAlt: text("image_alt").notNull().default(""),
  /** Markdown body */
  body: text("body").notNull(),
  status: text("status", { enum: ["draft", "pending", "published", "trash"] }).notNull().default("published"),
  authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
  /** Show the "On this page" table of contents on the article. */
  tocEnabled: boolean("toc_enabled").notNull().default(true),
  ...seoColumns,
  publishedAt: timestamp("published_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const pages = pgTable("pages", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  body: text("body").notNull().default(""),
  status: text("status", { enum: ["draft", "pending", "published", "trash"] }).notNull().default("draft"),
  authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
  ...seoColumns,
  schemaType: text("schema_type").notNull().default("WebPage"),
  publishedAt: timestamp("published_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** Category hubs. Seeded from src/lib/site.ts; editable under Posts > Categories. */
export const categoriesTable = pgTable("categories", {
  key: text("key").primaryKey(),
  /** URL path without slashes, e.g. "men/injury/bunions" */
  path: text("path").notNull().unique(),
  title: text("title").notNull(),
  intro: text("intro").notNull().default(""),
  parent: text("parent"),
  sortOrder: integer("sort_order").notNull().default(0),
});

/** Tags only need a description; the tag list itself comes from posts.tags. */
export const tagsTable = pgTable("tags", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
});

/**
 * Media library. Files shipped in public/uploads have a url and no data.
 * Files uploaded in the admin are stored in Postgres and served from /media/<id>/<filename>.
 */
export const media = pgTable("media", {
  id: uuid("id").primaryKey().defaultRandom(),
  url: text("url").notNull().unique(),
  filename: text("filename").notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull().default(0),
  alt: text("alt").notNull().default(""),
  title: text("title").notNull().default(""),
  caption: text("caption").notNull().default(""),
  data: bytea("data"),
  uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Site settings (Settings > General, Reading, SEO). */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/** Saved copies of a post or page. kind "autosave" keeps one row per user per item. */
export const revisions = pgTable("revisions", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** "post" or "page" */
  itemType: text("item_type").notNull(),
  itemId: uuid("item_id").notNull(),
  kind: text("kind", { enum: ["revision", "autosave"] }).notNull().default("revision"),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  body: text("body").notNull(),
  authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Affiliate products, inserted into articles with the [product id="..."] block. */
export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  image: text("image").notNull().default(""),
  imageAlt: text("image_alt").notNull().default(""),
  price: text("price").notNull().default(""),
  rating: text("rating").notNull().default(""),
  badge: text("badge").notNull().default(""),
  description: text("description").notNull().default(""),
  /** One per line */
  pros: text("pros").notNull().default(""),
  cons: text("cons").notNull().default(""),
  buttonText: text("button_text").notNull().default("Check price"),
  /** Layout and colours chosen in the product designer (JSON). */
  design: text("design").notNull().default("{}"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** Redirect manager. Checked before a page would 404. */
export const redirects = pgTable("redirects", {
  id: uuid("id").primaryKey().defaultRandom(),
  source: text("source").notNull().unique(),
  destination: text("destination").notNull(),
  /** 301 or 302 */
  code: integer("code").notNull().default(301),
  enabled: boolean("enabled").notNull().default(true),
  hits: integer("hits").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Pieces of a large upload, put back together when the last one arrives. */
export const uploadChunks = pgTable("upload_chunks", {
  uploadId: text("upload_id").notNull(),
  idx: integer("idx").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type PostRow = typeof posts.$inferSelect;
export type PageRow = typeof pages.$inferSelect;
export type MediaRow = typeof media.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type RedirectRow = typeof redirects.$inferSelect;
