import "server-only";
import fs from "node:fs";
import path from "node:path";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";

export type LibraryItem = { id: string; url: string; filename: string; mime: string; size: number; alt: string; title: string; caption: string; createdAt: string };

const MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif" };

/** Files shipped in public/uploads. They are added to the media table by `npm run db:seed`. */
export function bundledUploads() {
  const root = path.join(process.cwd(), "public", "uploads");
  const out: { url: string; filename: string; mime: string; size: number; mtime: Date }[] = [];
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else {
        const ext = e.name.split(".").pop()?.toLowerCase() ?? "";
        if (!MIME[ext]) continue;
        const st = fs.statSync(full);
        out.push({ url: "/uploads/" + path.relative(root, full).split(path.sep).join("/"), filename: e.name, mime: MIME[ext], size: st.size, mtime: st.mtime });
      }
    }
  };
  walk(root);
  return out;
}

/** Media library: uploaded files plus the bundled ones, newest first, without file bytes. */
export async function getLibrary(): Promise<LibraryItem[]> {
  if (!db) return [];
  const rows = await db
    .select({ id: media.id, url: media.url, filename: media.filename, mime: media.mime, size: media.size, alt: media.alt, title: media.title, caption: media.caption, createdAt: media.createdAt })
    .from(media)
    .orderBy(desc(media.createdAt));
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
