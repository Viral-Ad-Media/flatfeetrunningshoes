import { and, eq, sql } from "drizzle-orm";
import { permanentRedirect, redirect } from "next/navigation";
import { db } from "@/db";
import { redirects } from "@/db/schema";

/** Rank Math > Redirections: called before a page would 404. Does nothing when no redirect matches. */
export async function followRedirect(path: string[]) {
  if (!db) return;
  const source = "/" + path.map(decodeURIComponent).join("/").replace(/\/+$/, "") + "/";
  let row: { id: string; destination: string; code: number } | undefined;
  try {
    [row] = await db
      .select({ id: redirects.id, destination: redirects.destination, code: redirects.code })
      .from(redirects)
      .where(and(eq(redirects.source, source), eq(redirects.enabled, true)))
      .limit(1);
  } catch {
    return; // Table missing before the migration runs.
  }
  if (!row) return;
  await db.update(redirects).set({ hits: sql`${redirects.hits} + 1` }).where(eq(redirects.id, row.id)).catch(() => {});
  if (row.code === 302) redirect(row.destination);
  permanentRedirect(row.destination);
}
