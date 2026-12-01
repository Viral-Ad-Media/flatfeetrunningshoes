import { eq } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";

/** Serves files uploaded in the admin Media Library (stored in Postgres). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; name: string }> }) {
  const { id } = await params;
  if (!db || !/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const [row] = await db.select({ data: media.data, mime: media.mime }).from(media).where(eq(media.id, id));
  if (!row?.data) return new Response("Not found", { status: 404 });
  const safe = /^(image\/(png|jpeg|gif|webp|avif)|video\/(mp4|webm)|application\/pdf)$/.test(row.mime) ? row.mime : "application/octet-stream";
  return new Response(new Uint8Array(row.data), {
    headers: {
      "Content-Type": safe,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'",
    },
  });
}
