import "server-only";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";

export type LibraryItem = { id: string; url: string; filename: string; mime: string; size: number; alt: string; title: string; caption: string; createdAt: string };

export { bundledUploads } from "./uploads-fs";

/** Media library: uploaded files plus the bundled ones, newest first, without file bytes. */
export async function getLibrary(): Promise<LibraryItem[]> {
  if (!db) return [];
  const rows = await db
    .select({ id: media.id, url: media.url, filename: media.filename, mime: media.mime, size: media.size, alt: media.alt, title: media.title, caption: media.caption, createdAt: media.createdAt })
    .from(media)
    .orderBy(desc(media.createdAt));
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
