"use server";

import { and, asc, eq, lt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireDb } from "@/db";
import { media, uploadChunks } from "@/db/schema";
import { requireCap } from "@/lib/admin";
import { CHUNK_BYTES } from "@/lib/upload-constants";

import type { LibraryItem as MediaItem } from "@/lib/media";
export type { MediaItem };

const ALLOWED = /^(image\/(png|jpeg|gif|webp|avif)|video\/(mp4|webm)|application\/pdf)$/;
const MAX_BYTES = 64 * 1024 * 1024;

const cleanName = (n: string) =>
  n
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100) || "file";

export async function uploadChunk(form: FormData): Promise<{ done: false } | { done: true; item: MediaItem } | { error: string }> {
  const user = await requireCap("upload_files");
  const uploadId = String(form.get("uploadId") ?? "");
  const idx = Number(form.get("index"));
  const total = Number(form.get("total"));
  const filename = cleanName(String(form.get("filename") ?? "file"));
  const mime = String(form.get("mime") ?? "");
  const chunk = form.get("chunk");
  if (!/^[a-z0-9-]{8,64}$/.test(uploadId) || !Number.isInteger(idx) || !Number.isInteger(total) || idx < 0 || idx >= total) return { error: "Bad upload." };
  if (!ALLOWED.test(mime)) return { error: "Sorry, this file type is not permitted." };
  if (!(chunk instanceof Blob) || chunk.size > CHUNK_BYTES + 1024) return { error: "Bad upload chunk." };
  if (total * CHUNK_BYTES > MAX_BYTES + CHUNK_BYTES) return { error: "Files can be up to 64 MB." };
  const db = requireDb();
  await db.insert(uploadChunks).values({ uploadId, idx, data: Buffer.from(await chunk.arrayBuffer()) });
  // Clear abandoned uploads older than a day.
  await db.delete(uploadChunks).where(lt(uploadChunks.createdAt, new Date(Date.now() - 86400_000)));
  if (idx < total - 1) return { done: false };

  const parts = await db.select().from(uploadChunks).where(eq(uploadChunks.uploadId, uploadId)).orderBy(asc(uploadChunks.idx));
  if (parts.length !== total) return { error: "Some parts of the upload are missing. Please try again." };
  const data = Buffer.concat(parts.map((p) => p.data));
  await db.delete(uploadChunks).where(eq(uploadChunks.uploadId, uploadId));
  const id = crypto.randomUUID();
  const title = filename.replace(/\.[a-z0-9]+$/, "").replace(/[-_]+/g, " ");
  const [row] = await db
    .insert(media)
    .values({ id, url: `/media/${id}/${filename}`, filename, mime, size: data.length, data, title, uploadedBy: user.id })
    .returning();
  revalidatePath("/admin/media/");
  return { done: true, item: toItem(row) };
}

export async function updateMedia(id: string, fields: { alt: string; title: string; caption: string }) {
  await requireCap("upload_files");
  await requireDb().update(media).set(fields).where(eq(media.id, id));
  revalidatePath("/admin/media/");
  return { ok: true };
}

/** Replaces the stored bytes after crop/rotate. Built-in files from /uploads get a new edited copy. */
export async function saveEditedImage(form: FormData) {
  const user = await requireCap("upload_files");
  const id = String(form.get("id"));
  const file = form.get("file");
  if (!(file instanceof Blob) || file.size > CHUNK_BYTES) return { error: "Edited image is too large to save. Try a smaller crop." };
  const db = requireDb();
  const [row] = await db.select().from(media).where(eq(media.id, id));
  if (!row) return { error: "Not found." };
  const data = Buffer.from(await file.arrayBuffer());
  const mime = file.type || "image/jpeg";
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const base = row.filename.replace(/\.[a-z0-9]+$/, "").replace(/-edited(-\d+)?$/, "");
  const newId = crypto.randomUUID();
  const filename = `${base}-edited.${ext}`;
  // WordPress keeps the original and saves the edit as the attachment's file; we keep both rows.
  await db.insert(media).values({ id: newId, url: `/media/${newId}/${filename}`, filename, mime, size: data.length, data, alt: row.alt, title: row.title, caption: row.caption, uploadedBy: user.id });
  revalidatePath("/admin/media/");
  return { ok: true, id: newId };
}

export async function deleteMedia(ids: string[]) {
  await requireCap("upload_files");
  const db = requireDb();
  for (const id of ids) await db.delete(media).where(and(eq(media.id, id)));
  revalidatePath("/admin/media/");
  return { ok: true };
}

function toItem(r: typeof media.$inferSelect): MediaItem {
  return { id: r.id, url: r.url, filename: r.filename, mime: r.mime, size: r.size, alt: r.alt, title: r.title, caption: r.caption, createdAt: r.createdAt.toISOString() };
}
